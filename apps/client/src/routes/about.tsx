import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "../components/page-intro";
import { PageLayout } from "../components/page-layout";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({ meta: [{ title: "About the project | Link Shortener" }] }),
});

const benchmarks = [
  { target: "5,000", mac: ["5,000", "220 µs"], docker: ["≈5,000", "129 µs"] },
  { target: "10,000", mac: ["10,000", "284 µs"], docker: ["9,997", "167 µs"] },
  {
    target: "50,000",
    mac: ["42,011", "4.50 ms"],
    docker: ["49,873", "173 µs"],
  },
] as const;

function AboutPage() {
  return (
    <PageLayout>
      <div className="flex max-w-[760px] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <PageIntro
            title="About the project"
            description="This link shortener was built as part of three courses at Lapin AMK."
          />
          <ul
            lang="fi"
            className="list-disc space-y-1 pl-4 text-sm leading-[22px] text-muted marker:text-accent"
          >
            <li>
              Full Stack -sovelluskehitys: Frontend -{" "}
              <span className="whitespace-nowrap">R504TL220-3002</span>
            </li>
            <li>
              Web-ohjelmointi ja sovelluskehykset -{" "}
              <span className="whitespace-nowrap">R504TL213-3004</span>
            </li>
            <li>
              Full Stack -sovelluskehitys: Backend -{" "}
              <span className="whitespace-nowrap">R504TL209-3002</span>
            </li>
          </ul>
          <p className="section-description">
            The app creates short links and gives you a private dashboard to
            view clicks and manage each link.
          </p>
        </div>
        <AwsSetup />
        <LocalBenchmarks />
      </div>
    </PageLayout>
  );
}

function AwsSetup() {
  return (
    <section aria-labelledby="aws-setup">
      <h2 id="aws-setup" className="section-title">
        AWS setup
      </h2>
      <figure
        className="mt-3 rounded-xl bg-workspace p-4 sm:p-5"
        aria-label="Request flow from the browser through CloudFront to the two AWS origins"
      >
        <div className="flex flex-col items-center gap-1 text-sm leading-5 font-semibold">
          <span>Browser</span>
          <span className="text-xs font-normal text-muted">
            HTTPS <span aria-hidden="true">↓</span>
          </span>
          <span className="rounded-lg bg-mint px-3 py-1.5 text-primary">
            CloudFront
          </span>
        </div>
        <div
          aria-hidden="true"
          className="mx-auto hidden h-3 w-px bg-accent/40 sm:block"
        />
        <dl className="relative mt-3 grid gap-3 sm:mt-0 sm:grid-cols-2 sm:pt-3 sm:before:absolute sm:before:inset-x-[calc(25%-3px)] sm:before:top-0 sm:before:border-t sm:before:border-accent/40">
          <div className="relative rounded-lg bg-white px-3 py-2.5 sm:before:absolute sm:before:bottom-full sm:before:left-1/2 sm:before:h-3 sm:before:border-l sm:before:border-accent/40">
            <dt className="text-xs font-semibold text-accent">Website</dt>
            <dd className="mt-1 text-sm leading-5">
              <span className="block font-semibold">Private S3 bucket</span>
              <span className="text-muted">Serves the React build</span>
            </dd>
          </div>
          <div className="relative rounded-lg bg-white px-3 py-2.5 sm:before:absolute sm:before:bottom-full sm:before:left-1/2 sm:before:h-3 sm:before:border-l sm:before:border-accent/40">
            <dt className="text-xs font-semibold text-accent">
              API and short links{" "}
              <span className="font-normal text-muted">
                via a private VPC origin
              </span>
            </dt>
            <dd className="mt-1 text-sm leading-5">
              <span className="block font-semibold">
                One EC2 instance in Stockholm
              </span>
              <span className="text-muted">
                OpenResty/Lua, Bun, Redis, and PostgreSQL
              </span>
            </dd>
          </div>
        </dl>
      </figure>
    </section>
  );
}

function LocalBenchmarks() {
  return (
    <section aria-labelledby="local-benchmarks">
      <h2 id="local-benchmarks" className="section-title">
        Local benchmarks
      </h2>
      <table className="mt-2 w-full table-fixed text-left text-[13px] leading-5 sm:text-sm">
        <caption className="mb-3 text-left text-sm text-muted">
          30-second tests on one warmed link. Results show achieved RPS and
          median latency (p50).
        </caption>
        <thead className="bg-field">
          <tr>
            <th scope="col" className="w-1/4 px-2 py-2 font-semibold sm:px-3">
              Target RPS
            </th>
            <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
              Mac terminal
            </th>
            <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
              Inside Docker
            </th>
          </tr>
        </thead>
        <tbody>
          {benchmarks.map((run) => (
            <tr key={run.target} className="border-b border-mint">
              <th
                scope="row"
                className="px-2 py-2 align-top font-semibold sm:px-3"
              >
                {run.target}
              </th>
              {(["mac", "docker"] as const).map((mode) => (
                <td key={mode} className="px-2 py-2 align-top sm:px-3">
                  <span className="block whitespace-nowrap sm:inline">
                    {run[mode][0]} RPS
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline">
                    {" "}
                    ·{" "}
                  </span>
                  <span className="whitespace-nowrap text-muted">
                    {run[mode][1]}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[13px] leading-5 text-hint">
        Inside Docker, p50 reached <strong>173 µs</strong> near 50,000 RPS. The
        run missed the strict target with 3,823 dropped requests.
      </p>
    </section>
  );
}
