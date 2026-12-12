import { Link } from "@tanstack/react-router";
import { PageIntro } from "../../components/page-intro";
import { PageLayout } from "../../components/page-layout";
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
  return (
    <PageLayout tone="dashboard">
      <div className="flex flex-col gap-8">
        <PageIntro
          title="Your shortened link"
          description={
            link.isDeleted
              ? "You can review this link’s saved details and copy its URL or private code."
              : "This dashboard shows your link’s current details and activity. Use the private edit code below to return later."
          }
          className="max-w-[796px]"
        />
        {link.isDeleted && (
          <p
            role="status"
            className="rounded-[10px] bg-mint px-4 py-3 text-sm font-semibold text-primary"
          >
            This link has been deleted. This dashboard is read-only.
          </p>
        )}
        <LinkDetails
          totalClicks={link.opens}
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
          Manage another link
        </Link>
      </div>
    </PageLayout>
  );
}
