import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { selectLocale } from "../i18n/locale";

const languages = [
  { locale: "fi", label: "Suomi" },
  { locale: "en", label: "English" },
] as const;

export function AppHeader() {
  const { i18n, t } = useTranslation();
  return (
    <header className="bg-white">
      <div className="page-container flex min-h-20 flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-3 rounded-sm text-base leading-6 font-semibold tracking-[-0.0175em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-mint text-xl font-bold tracking-[-0.03em] text-primary"
          >
            L
          </span>
          {t("header.brand")}
        </Link>
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <nav aria-label={t("header.navigation")}>
            <Link
              to="/about"
              activeOptions={{ exact: true }}
              className="group inline-flex items-center gap-2 rounded-sm text-sm leading-5 font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              {t("about.title")}
              <span
                aria-hidden="true"
                className="text-base group-data-[status=active]:hidden"
              >
                →
              </span>
            </Link>
          </nav>
          <fieldset className="min-w-0">
            <legend className="sr-only">{t("header.language")}</legend>
            <div className="flex gap-0.5 rounded-lg bg-field p-0.5">
              {languages.map((language) => (
                <button
                  key={language.locale}
                  type="button"
                  lang={language.locale}
                  aria-label={language.label}
                  aria-pressed={i18n.resolvedLanguage === language.locale}
                  onClick={() => selectLocale(i18n, language.locale)}
                  className="cursor-pointer rounded-md px-2.5 py-1.5 text-xs leading-5 font-semibold text-muted hover:bg-mint hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:text-white"
                >
                  {language.locale.toUpperCase()}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>
    </header>
  );
}
