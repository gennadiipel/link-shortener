import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageIntro } from "../../components/page-intro";
import { PageLayout } from "../../components/page-layout";
import { formatNumber } from "../../i18n/locale";
import type { LinkDashboard } from "./api/get-dashboard";
import { LinkDetails } from "./link-details";
import { PrivateEditCode } from "./private-edit-code";

export function LinkDashboardPage({
  link,
  editCode,
}: {
  link: LinkDashboard;
  editCode: string;
}) {
  const { i18n, t } = useTranslation();
  return (
    <PageLayout tone="dashboard">
      <div className="flex flex-col gap-8">
        <PageIntro
          title={t("dashboard.title")}
          description={t(
            link.isDeleted
              ? "dashboard.deletedDescription"
              : "dashboard.description",
          )}
          className="max-w-[796px]"
        />
        {link.isDeleted && (
          <p
            role="status"
            className="rounded-[10px] bg-mint px-4 py-3 text-sm font-semibold text-primary"
          >
            {t("dashboard.deletedNotice")}
          </p>
        )}
        <LinkDetails
          totalClicks={formatNumber(i18n.language, BigInt(link.opens))}
          shortUrl={link.shortUrl}
          destinationUrl={link.targetUrl}
          editCode={editCode}
          isDeleted={link.isDeleted}
        />
        <PrivateEditCode code={editCode} isDeleted={link.isDeleted} />
        <Link
          to="/"
          hash="manage-link"
          className="self-start rounded-sm text-sm font-semibold text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {t("dashboard.manageAnother")}
        </Link>
      </div>
    </PageLayout>
  );
}
