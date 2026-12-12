package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"regexp"
	"slices"
	"strings"
	"sync"
	"syscall"
	"time"
)

const (
	destination = "http://benchmark.invalid/load-test"
	duration    = 30 * time.Second
	interval    = 200 * time.Microsecond
	workers     = 256
)

var shortPath = regexp.MustCompile(`^/[a-z0-9]{7}$`)

func main() {
	docker := flag.Bool("docker", false, "reach OpenResty on the local Compose network")
	flag.Usage = func() {
		fmt.Fprintln(flag.CommandLine.Output(), "Usage: load [--docker] [5k|10k|50k] (default 5k)")
	}
	flag.Parse()
	rates := map[string]int{"": 5000, "5k": 5000, "10k": 10000, "50k": 50000}
	rate, valid := rates[flag.Arg(0)]
	if !valid || flag.NArg() > 1 {
		flag.Usage()
		os.Exit(2)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	err := benchmark(ctx, rate, *docker)
	stop()
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func localOrigin(ctx context.Context, docker bool) (string, error) {
	if !docker {
		return "http://127.0.0.1:8080", nil
	}
	ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	addresses, err := net.DefaultResolver.LookupNetIP(ctx, "ip4", "nginx.")
	if err != nil {
		return "", fmt.Errorf("could not find OpenResty on the Compose network: %w", err)
	}
	for _, address := range addresses {
		if address.IsPrivate() {
			return "http://" + net.JoinHostPort(address.String(), "80"), nil
		}
	}
	return "", errors.New("OpenResty must resolve to a private Docker address")
}

func benchmark(ctx context.Context, rate int, docker bool) error {
	origin, err := localOrigin(ctx, docker)
	if err != nil {
		return err
	}
	client := &http.Client{
		Timeout: 3 * time.Second,
		// A fresh transport uses direct connections regardless of shell proxy settings.
		Transport: &http.Transport{
			MaxIdleConnsPerHost: workers,
			IdleConnTimeout:     duration,
		},
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}
	defer client.CloseIdleConnections()
	path, secret, err := createLink(ctx, client, origin)
	if err != nil {
		return err
	}
	defer func() {
		if err := deleteLink(client, origin, path, secret); err != nil {
			fmt.Fprintln(os.Stderr, "Could not clean up the benchmark link:", err)
		}
	}()
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, origin+path, nil)
	if err != nil {
		return err
	}
	if !redirectOK(client, request) {
		return errors.New("benchmark link failed to warm up")
	}
	fmt.Printf("Testing %s at %d RPS for %s\n", origin, rate, duration)
	return measure(ctx, client, request, rate)
}

func createLink(ctx context.Context, client *http.Client, origin string) (string, string, error) {
	body := strings.NewReader(`{"targetUrl":"` + destination + `"}`)
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, origin+"/api/links", body)
	if err != nil {
		return "", "", err
	}
	request.Header.Set("Content-Type", "application/json")
	response, err := client.Do(request)
	if err != nil {
		return "", "", fmt.Errorf("could not create a local benchmark link: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusCreated {
		return "", "", fmt.Errorf("link creation returned HTTP %d", response.StatusCode)
	}
	var link struct {
		ShortURL   string `json:"shortUrl"`
		SecretCode string `json:"secretCode"`
	}
	if err := json.NewDecoder(io.LimitReader(response.Body, 4096)).Decode(&link); err != nil {
		return "", "", fmt.Errorf("could not read the benchmark short link: %w", err)
	}
	parsed, err := url.Parse(link.ShortURL)
	if err != nil || !shortPath.MatchString(parsed.Path) || link.SecretCode == "" {
		return "", "", errors.New("link creation returned an invalid short link")
	}
	return parsed.Path, link.SecretCode, nil
}

func deleteLink(client *http.Client, origin, path, secret string) error {
	query := url.Values{"secretCode": {secret}}
	request, err := http.NewRequest(http.MethodDelete, origin+"/api/links"+path+"?"+query.Encode(), nil)
	if err != nil {
		return errors.New("could not build the delete request")
	}
	response, err := client.Do(request)
	if err != nil {
		return errors.New("delete request failed")
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusNoContent {
		return fmt.Errorf("link deletion returned HTTP %d", response.StatusCode)
	}
	return nil
}

func redirectOK(client *http.Client, request *http.Request) bool {
	response, err := client.Do(request)
	if err != nil {
		return false
	}
	_, readErr := io.Copy(io.Discard, response.Body)
	response.Body.Close()
	return readErr == nil && response.StatusCode == http.StatusFound &&
		response.Header.Get("Location") == destination && response.Header.Get("Cache-Control") == "no-store"
}

func measure(ctx context.Context, client *http.Client, request *http.Request, rate int) error {
	batch := rate / int(time.Second/interval)
	latencies := make([]time.Duration, rate*int(duration/time.Second))
	jobs := make(chan int, workers)
	var done sync.WaitGroup
	for range workers {
		done.Add(1)
		go func() {
			defer done.Done()
			for index := range jobs {
				started := time.Now()
				latencies[index] = -1
				if redirectOK(client, request) {
					latencies[index] = time.Since(started)
				}
			}
		}()
	}

	started := time.Now()
	for first := 0; first < len(latencies); first += batch {
		due := started.Add(time.Duration(first/batch) * interval)
		if wait := time.Until(due); wait > 0 {
			time.Sleep(wait)
		}
		if ctx.Err() != nil || time.Since(started) >= duration {
			break
		}
		for index := first; index < first+batch; index++ {
			select {
			case jobs <- index:
			default:
			}
		}
	}
	close(jobs)
	done.Wait()
	elapsed := time.Since(started)
	if ctx.Err() != nil {
		return errors.New("benchmark interrupted")
	}

	var failed, dropped int
	successes := latencies[:0]
	for _, latency := range latencies {
		switch {
		case latency == 0:
			dropped++
		case latency < 0:
			failed++
		default:
			successes = append(successes, latency)
		}
	}
	fmt.Printf("Achieved %.0f RPS | completed %d/%d | errors %d | dropped %d\n",
		float64(len(successes))/max(elapsed, duration).Seconds(), len(successes), len(latencies), failed, dropped)
	var p50 time.Duration
	if len(successes) > 0 {
		slices.Sort(successes)
		percentile := func(percent int) time.Duration { return successes[(len(successes)*percent+99)/100-1] }
		p50 = percentile(50)
		fmt.Printf("p50 %s | p95 %s | p99 %s\n", p50, percentile(95), percentile(99))
	}
	if failed != 0 || dropped != 0 || p50 >= time.Millisecond {
		return errors.New("target missed (requires p50 below 1 ms with zero errors and zero drops)")
	}
	fmt.Println("Target met")
	return nil
}
