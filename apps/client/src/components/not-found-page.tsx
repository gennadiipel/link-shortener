import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageIntro } from "./page-intro";
import { PageLayout } from "./page-layout";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <PageLayout tone="workspace" centered>
      <div className="grid w-full items-center gap-8 md:grid-cols-[minmax(0,1.03fr)_minmax(0,1fr)] md:gap-10 lg:gap-24">
        <div className="flex flex-col items-start gap-7">
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-4.5 font-semibold tracking-widest text-accent uppercase">
              {t("status.notFoundCode")}
            </p>
            <PageIntro
              title={t("status.notFound")}
              description={t("status.notFoundDescription")}
            />
          </div>
          <Link
            to="/"
            className="inline-flex h-13 items-center gap-2.5 rounded-[10px] bg-primary px-[22px] text-sm leading-5 font-semibold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span aria-hidden="true">←</span>
            {t("status.home")}
          </Link>
        </div>
        <p
          aria-hidden="true"
          className="text-[clamp(7rem,17vw,14.75rem)] leading-none font-bold tracking-[-0.068em] text-[#507565] md:text-right"
        >
          404
        </p>
      </div>
    </PageLayout>
  );
}
