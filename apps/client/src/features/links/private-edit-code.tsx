import { useId } from "react";
import { CopyButton } from "../../components/ui/copy-button";
import { HelperText } from "../../components/ui/helper-text";
import { TextField } from "../../components/ui/text-field";

type PrivateEditCodeProps = {
  code: string;
  isDeleted: boolean;
};

export function PrivateEditCode({ code, isDeleted }: PrivateEditCodeProps) {
  const headingId = useId();
  const descriptionId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-3.5"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={headingId} className="section-title">
          Private edit-access code
        </h2>
        <p id={descriptionId} className="section-description">
          {isDeleted
            ? "Use this code to reopen this read-only dashboard."
            : "Use this code to reopen this dashboard and manage your link."}
        </p>
      </div>
      <div className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_132px]">
        <TextField
          label="Private edit-access code"
          hideLabel
          value={code}
          readOnly
          surface="white"
          aria-describedby={descriptionId}
          className="font-semibold tracking-[0.04em]"
        />
        <CopyButton key={code} value={code} label="Copy code" />
      </div>
      <HelperText>
        Keep this code somewhere secure. Anyone with it can access this link’s
        dashboard.
      </HelperText>
    </section>
  );
}
