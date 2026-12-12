import { useId } from "react";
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
  const { host, pathname, search, hash } = new URL(shortUrl);
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-[22px]"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={headingId} className="section-title">
          Link details
        </h2>
        <p className="section-description">
          {isDeleted
            ? "Saved information for this deleted link. Copying is still available."
            : "Review, copy, and manage this shortened link."}
        </p>
      </div>
      <dl className="grid min-w-0 items-start gap-5 md:grid-cols-[1fr_1.27fr_2.4fr] md:gap-8 lg:grid-cols-[224px_284px_minmax(0,1fr)]">
        <Metric
          label="Total clicks"
          value={totalClicks}
          valueSize="large"
          description="Lifetime clicks since the link was created"
        />
        <Metric
          label="Shortened link"
          value={
            <>
              {host}
              <wbr />
              {pathname + search + hash}
            </>
          }
          description="The public shortened URL"
          accent
        />
        <Metric
          label="Destination URL"
          value={destinationUrl}
          description="The original URL this link points to"
        />
      </dl>
      <div className="grid min-w-0 grid-cols-2 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_104px_104px]">
        <TextField
          label="Shortened link"
          hideLabel
          value={shortUrl}
          readOnly
          surface="white"
          containerClassName="col-span-2 sm:col-span-1"
        />
        <CopyButton key={shortUrl} value={shortUrl} label="Copy" />
        <Button
          variant="danger"
          disabled={isDeleted || deletion.isPending}
          onClick={() => {
            void deletion.remove();
          }}
        >
          {isDeleted ? "Deleted" : deletion.isPending ? "Deleting…" : "Delete"}
        </Button>
      </div>
      {deletion.error && (
        <p role="alert" className="text-sm text-danger">
          {deletion.error}
        </p>
      )}
    </section>
  );
}
