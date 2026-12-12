import {
  ClientOnly,
  createRootRoute,
  type ErrorComponentProps,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useHydrated,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PageIntro } from "../components/page-intro";
import { PageLayout } from "../components/page-layout";
import { Button } from "../components/ui/button";
import { LocaleProvider } from "../i18n/locale";
import "../styles.css";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
    ],
  }),
  component: AppOutlet,
  shellComponent: RootShell,
  notFoundComponent: NotFoundPage,
  errorComponent: AppError,
});

function AppOutlet() {
  return (
    <ClientOnly>
      <Outlet />
    </ClientOnly>
  );
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <RootDocument>{children}</RootDocument>
    </LocaleProvider>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  const { i18n, t } = useTranslation();
  const hydrated = useHydrated();
  const routeId = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId,
  });
  const pageTitle =
    routeId === "/about"
      ? t("about.title")
      : routeId === "/dashboard/$code"
        ? t("dashboard.title")
        : null;
  const appName = t("header.appName");

  return (
    <html lang={i18n.resolvedLanguage ?? "fi"}>
      <head>
        <HeadContent />
        <title>
          {hydrated && pageTitle ? `${pageTitle} | ${appName}` : appName}
        </title>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <PageLayout>
      <PageIntro title={t("status.notFound")} />
      <Link
        to="/"
        className="mt-4 inline-block text-sm font-semibold text-accent underline"
      >
        {t("status.home")}
      </Link>
    </PageLayout>
  );
}

function AppError({ reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  return (
    <PageLayout>
      <PageIntro title={t("status.unexpectedError")} />
      <Button className="mt-4" onClick={reset}>
        {t("status.retry")}
      </Button>
    </PageLayout>
  );
}
