import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageIntro } from "../components/page-intro";
import { PageLayout } from "../components/page-layout";
import { formatNumber } from "../i18n/locale";

export const Route = createFileRoute("/about")({
  component: AboutPage,
});

const peakBenchmark = {
  target: 50_000,
  mac: [42_011, 4_500],
  docker: [49_873, 173],
} as const;
const benchmarks = [
  { target: 5_000, mac: [5_000, 220], docker: [5_000, 129, true] },
  { target: 10_000, mac: [10_000, 284], docker: [9_997, 167] },
  peakBenchmark,
] as const;

function AboutPage() {
  const { t } = useTranslation();
  return (
    <PageLayout>
      <div className="flex max-w-[760px] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <PageIntro
            title={t("about.title")}
            description={t("about.introduction")}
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
          <p className="section-description">{t("about.summary")}</p>
        </div>
        <AwsSetup />
        <LocalBenchmarks />
      </div>
    </PageLayout>
  );
}

function AwsSetup() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="aws-setup">
      <h2 id="aws-setup" className="section-title">
        {t("about.awsTitle")}
      </h2>
      <figure
        className="mt-3 rounded-xl bg-workspace p-4 sm:p-5"
        aria-label={t("about.diagramLabel")}
      >
        <div className="flex flex-col items-center gap-1 text-sm leading-5 font-semibold">
          <span>{t("about.browser")}</span>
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
            <dt className="text-xs font-semibold text-accent">
              {t("about.website")}
            </dt>
            <dd className="mt-1 text-sm leading-5">
              <span className="block font-semibold">
                {t("about.siteOrigin")}
              </span>
              <span className="text-muted">{t("about.siteDescription")}</span>
            </dd>
          </div>
          <div className="relative rounded-lg bg-white px-3 py-2.5 sm:before:absolute sm:before:bottom-full sm:before:left-1/2 sm:before:h-3 sm:before:border-l sm:before:border-accent/40">
            <dt className="text-xs font-semibold text-accent">
              {t("about.api")}{" "}
              <span className="font-normal text-muted">
                {t("about.apiPath")}
              </span>
            </dt>
            <dd className="mt-1 text-sm leading-5">
              <span className="block font-semibold">{t("about.backend")}</span>
              <span className="text-muted">{t("about.backendServices")}</span>
            </dd>
          </div>
        </dl>
      </figure>
    </section>
  );
}

function LocalBenchmarks() {
  const { i18n, t } = useTranslation();
  const locale = i18n.language;
  return (
    <section aria-labelledby="local-benchmarks">
      <h2 id="local-benchmarks" className="section-title">
        {t("about.benchmarkTitle")}
      </h2>
      <table className="mt-2 w-full table-fixed text-left text-[13px] leading-5 sm:text-sm">
        <caption className="mb-3 text-left text-sm text-muted">
          {t("about.benchmarkCaption")}
        </caption>
        <thead className="bg-field">
          <tr>
            <th scope="col" className="w-1/4 px-2 py-2 font-semibold sm:px-3">
              {t("about.targetRate")}
            </th>
            <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
              {t("about.mac")}
            </th>
            <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
              {t("about.docker")}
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
                {formatNumber(locale, run.target)}
              </th>
              {(["mac", "docker"] as const).map((mode) => {
                const [rate, microseconds, approximate] = run[mode];
                return (
                  <td key={mode} className="px-2 py-2 align-top sm:px-3">
                    <span className="block whitespace-nowrap sm:inline">
                      {approximate && "≈"}
                      {formatNumber(locale, rate)} RPS
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">
                      {" "}
                      ·{" "}
                    </span>
                    <span className="whitespace-nowrap text-muted">
                      {formatLatency(locale, microseconds)}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[13px] leading-5 text-hint">
        {t("about.benchmarkNoteStart")}{" "}
        <strong>{formatLatency(locale, peakBenchmark.docker[1])}</strong>{" "}
        {t("about.benchmarkNoteEnd", {
          rate: formatNumber(locale, peakBenchmark.target),
        })}
      </p>
    </section>
  );
}

function formatLatency(locale: string, microseconds: number) {
  return microseconds < 1_000
    ? `${formatNumber(locale, microseconds)} µs`
    : `${formatNumber(locale, microseconds / 1_000, 2)} ms`;
}
