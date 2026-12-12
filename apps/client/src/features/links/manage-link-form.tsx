import { useId } from "react";
import { Button } from "../../components/ui/button";
import { FormSection } from "../../components/ui/form-section";
import { HelperText } from "../../components/ui/helper-text";
import { TextField } from "../../components/ui/text-field";
import { useManageLink } from "./use-manage-link";

export function ManageLinkForm() {
  const helperId = useId();
  const management = useManageLink();

  return (
    <FormSection
      id="manage-link"
      title="Manage the existing link"
      description="Enter your shortened URL and private edit code to reopen its dashboard."
    >
      <form
        aria-label="Manage an existing link"
        noValidate
        aria-busy={management.isPending}
        className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_8.25rem]"
        onSubmit={(event) => {
          event.preventDefault();
          void management.submit();
        }}
      >
        <TextField
          label="Shortened URL"
          name="shortUrl"
          ref={management.urlRef}
          value={management.shortUrl}
          onChange={(event) =>
            management.change("shortUrl", event.currentTarget.value)
          }
          readOnly={management.isPending}
          error={management.errors.shortUrl}
          type="url"
          placeholder="Enter your shortened URL"
          autoCapitalize="none"
          spellCheck={false}
        />
        <TextField
          label="Private edit code"
          name="editCode"
          ref={management.secretRef}
          value={management.secretCode}
          onChange={(event) =>
            management.change("secretCode", event.currentTarget.value)
          }
          readOnly={management.isPending}
          error={management.errors.secretCode}
          type="text"
          placeholder="Enter private edit code"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={helperId}
        />
        <Button
          type="submit"
          disabled={management.isPending}
          className="sm:mt-[26px]"
        >
          {management.isPending ? "Opening…" : "Manage link"}
        </Button>
      </form>
      {management.submitError && (
        <p role="alert" className="text-sm text-danger">
          {management.submitError}
        </p>
      )}
      <HelperText id={helperId}>
        Use the private edit code shown on the link’s dashboard.
      </HelperText>
    </FormSection>
  );
}
