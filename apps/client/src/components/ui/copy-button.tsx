import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./button";

export function CopyButton({
  value,
  label,
  className = "",
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    setPending(true);
    setError(false);
    setCopied(false);
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={`flex min-w-0 shrink-0 flex-col gap-1 ${className}`}>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => {
          void copy();
        }}
      >
        {copied ? t("clipboard.copied") : label}
      </Button>
      <span role="status" className="sr-only">
        {copied ? t("clipboard.announcement") : ""}
      </span>
      {error && (
        <p role="alert" className="max-w-48 text-xs text-danger">
          {t("clipboard.failed")}
        </p>
      )}
    </div>
  );
}
