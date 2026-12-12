import { PageIntro } from "../../components/page-intro";
import { PageLayout } from "../../components/page-layout";
import { ManageLinkForm } from "./manage-link-form";
import { ShortenLinkForm } from "./shorten-link-form";

export function CreateLinkPage() {
  const { t } = useTranslation();
  return (
    <PageLayout>
      <PageIntro
        title={t("home.title")}
        description={t("home.description")}
        className="max-w-[690px]"
      />
      <div className="mt-9 flex flex-col gap-9 lg:mt-[46px]">
        <ShortenLinkForm />
        <ManageLinkForm />
      </div>
    </PageLayout>
  );
}

import { useTranslation } from "react-i18next";
