import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui/button";
import { FormSection } from "../../components/ui/form-section";
import { HelperText } from "../../components/ui/helper-text";
import { TextField } from "../../components/ui/text-field";
import { useCreateLink } from "./use-create-link";

export function ShortenLinkForm() {
  const helperId = useId();
  const creation = useCreateLink();
  const { t } = useTranslation();

  return (
    <FormSection
      title={t("create.title")}
      description={t("create.description")}
    >
      <form
        aria-label={t("create.formLabel")}
        noValidate
        aria-busy={creation.isPending}
        className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void creation.submit();
        }}
      >
        <TextField
          label={t("create.inputLabel")}
          hideLabel
          name="targetUrl"
          ref={creation.inputRef}
          type="url"
          value={creation.targetUrl}
          onChange={(event) =>
            creation.changeTargetUrl(event.currentTarget.value)
          }
          readOnly={creation.isReadOnly}
          error={
            creation.fieldError ? t(`create.${creation.fieldError}`) : null
          }
          placeholder="https://example.com/long-page"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={helperId}
        />
        <Button
          type="submit"
          disabled={creation.isPending}
          className="sm:min-w-33"
        >
          {t(creation.buttonLabel)}
        </Button>
      </form>
      {creation.submitError && (
        <p role="alert" className="text-sm leading-normal text-danger">
          {t(`create.${creation.submitError}`)}
        </p>
      )}
      <HelperText id={helperId}>{t("create.hint")}</HelperText>
    </FormSection>
  );
}
