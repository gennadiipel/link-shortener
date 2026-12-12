import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-button";
import { Metric } from "../../components/ui/metric";
import { TextField } from "../../components/ui/text-field";
import { useDeleteLink } from "./use-delete-link";

type LinkDetailsProps = {
  totalClicks: string | number;
  shortUrl: string;
  destinationUrl: string;
  editCode: string;
  isDeleted: boolean;
};

export function LinkDetails({
  totalClicks,
  shortUrl,
  destinationUrl,
  editCode,
  isDeleted,
}: LinkDetailsProps) {
  const headingId = useId();
  const deletion = useDeleteLink(shortUrl, editCode, isDeleted);
  const { t } = useTranslation();
  const { host, pathname, search, hash } = new URL(shortUrl);
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-[22px]"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={headingId} className="section-title">
          {t("dashboard.detailsTitle")}
        </h2>
        <p className="section-description">
          {t(
            isDeleted
              ? "dashboard.deletedDetailsDescription"
              : "dashboard.detailsDescription",
          )}
        </p>
      </div>
      <dl className="grid min-w-0 items-start gap-5 md:grid-cols-[1fr_1.27fr_2.4fr] md:gap-8 lg:grid-cols-[224px_284px_minmax(0,1fr)]">
        <Metric
          label={t("dashboard.clicksLabel")}
          value={totalClicks}
          valueSize="large"
          description={t("dashboard.clicksDescription")}
        />
        <Metric
          label={t("dashboard.shortLabel")}
          value={
            <>
              {host}
              <wbr />
              {pathname + search + hash}
            </>
          }
          description={t("dashboard.shortDescription")}
          accent
        />
        <Metric
          label={t("dashboard.destinationLabel")}
          value={destinationUrl}
          description={t("dashboard.destinationDescription")}
        />
      </dl>
      <div className="grid min-w-0 grid-cols-2 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <TextField
          label={t("dashboard.shortLabel")}
          hideLabel
          value={shortUrl}
          readOnly
          surface="white"
          containerClassName="col-span-2 sm:col-span-1"
        />
        <CopyButton
          key={shortUrl}
          value={shortUrl}
          label={t("clipboard.copy")}
          className="sm:min-w-26"
        />
        <Button
          variant="danger"
          disabled={isDeleted || deletion.isPending}
          className="sm:min-w-26"
          onClick={() => {
            void deletion.remove();
          }}
        >
          {t(
            isDeleted
              ? "dashboard.deleted"
              : deletion.isPending
                ? "dashboard.deleting"
                : "dashboard.delete",
          )}
        </Button>
      </div>
      {deletion.failed && (
        <p role="alert" className="text-sm text-danger">
          {t("dashboard.deleteFailed")}
        </p>
      )}
    </section>
  );
}
