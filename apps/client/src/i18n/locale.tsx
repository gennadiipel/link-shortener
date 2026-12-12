import { createInstance, type i18n as I18n } from "i18next";
import { type ReactNode, useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";
import { type Locale, messages } from "./messages";

const storageKey = "link-shortener.locale";
function createLocaleInstance() {
  const instance = createInstance();
  void instance.init({
    lng: "fi",
    fallbackLng: "fi",
    supportedLngs: ["fi", "en"],
    resources: {
      fi: { translation: messages.fi },
      en: { translation: messages.en },
    },
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [instance] = useState(createLocaleInstance);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "fi" || saved === "en") void instance.changeLanguage(saved);
    } catch {
      // The static default also works when storage is unavailable.
    }
  }, [instance]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}

export function selectLocale(instance: I18n, locale: Locale) {
  void instance.changeLanguage(locale);
  try {
    window.localStorage.setItem(storageKey, locale);
  } catch {
    // The selection still applies to the current session.
  }
}

export function formatNumber(
  locale: string,
  value: number | bigint,
  decimals = 0,
) {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "fi-FI", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
