import { useRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageIntro } from "../../components/page-intro";
import { PageLayout } from "../../components/page-layout";
import { Button } from "../../components/ui/button";

export function DashboardPending() {
  const { t } = useTranslation();
  return (
    <PageLayout tone="dashboard">
      <PageIntro title={t("dashboard.title")} />
      <p role="status" className="mt-4 text-sm text-muted">
        {t("dashboard.loading")}
      </p>
    </PageLayout>
  );
}

export function DashboardError() {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <PageLayout tone="dashboard">
      <PageIntro title={t("dashboard.title")} />
      <div className="mt-4 flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-danger">
          {t("dashboard.loadFailed")}
        </p>
        <Button
          onClick={() => {
            void router.invalidate();
          }}
        >
          {t("status.retry")}
        </Button>
      </div>
    </PageLayout>
  );
}
