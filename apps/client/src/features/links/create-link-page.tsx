import { PageIntro } from "../../components/page-intro";
import { PageLayout } from "../../components/page-layout";
import { ManageLinkForm } from "./manage-link-form";
import { ShortenLinkForm } from "./shorten-link-form";

export function CreateLinkPage() {
  return (
    <PageLayout>
      <PageIntro
        title="Create a link"
        description="Paste a URL and shorten it. You’ll get a dashboard with the shortened link and a private edit code."
        className="max-w-[690px]"
      />
      <div className="mt-9 flex flex-col gap-9 lg:mt-[46px]">
        <ShortenLinkForm />
        <ManageLinkForm />
      </div>
    </PageLayout>
  );
}
