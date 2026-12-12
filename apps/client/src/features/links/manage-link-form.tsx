import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui/button";
import { FormSection } from "../../components/ui/form-section";
import { HelperText } from "../../components/ui/helper-text";
import { TextField } from "../../components/ui/text-field";
import { useManageLink } from "./use-manage-link";

export function ManageLinkForm() {
  const helperId = useId();
  const management = useManageLink();
  const { t } = useTranslation();

  return (
    <FormSection
      id="manage-link"
      title={t("manage.title")}
      description={t("manage.description")}
    >
      <form
        aria-label={t("manage.formLabel")}
        noValidate
        aria-busy={management.isPending}
        className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void management.submit();
        }}
      >
        <TextField
          label={t("manage.urlLabel")}
          name="shortUrl"
          ref={management.urlRef}
          value={management.shortUrl}
          onChange={(event) =>
            management.change("shortUrl", event.currentTarget.value)
          }
          readOnly={management.isPending}
          error={
            management.errors.shortUrl ? t(management.errors.shortUrl) : null
          }
          type="url"
          placeholder={t("manage.urlPlaceholder")}
          autoCapitalize="none"
          spellCheck={false}
        />
        <TextField
          label={t("manage.codeLabel")}
          name="editCode"
          ref={management.secretRef}
          value={management.secretCode}
          onChange={(event) =>
            management.change("secretCode", event.currentTarget.value)
          }
          readOnly={management.isPending}
          error={
            management.errors.secretCode
              ? t(management.errors.secretCode)
              : null
          }
          type="text"
          placeholder={t("manage.codePlaceholder")}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={helperId}
        />
        <Button
          type="submit"
          disabled={management.isPending}
          className="sm:mt-[26px] sm:min-w-33"
        >
          {t(management.isPending ? "manage.pending" : "manage.submit")}
        </Button>
      </form>
      {management.submitFailed && (
        <p role="alert" className="text-sm text-danger">
          {t("manage.failed")}
        </p>
      )}
      <HelperText id={helperId}>{t("manage.hint")}</HelperText>
    </FormSection>
  );
}
