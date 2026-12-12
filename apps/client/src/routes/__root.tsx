import {
  ClientOnly,
  createRootRoute,
  type ErrorComponentProps,
  HeadContent,
  Outlet,
  Scripts,
  useHydrated,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { NotFoundPage } from "../components/not-found-page";
import { PageIntro } from "../components/page-intro";
import { PageLayout } from "../components/page-layout";
import { Button } from "../components/ui/button";
import { LocaleProvider } from "../i18n/locale";
import "../styles.css";

const pageTitles: Partial<
  Record<string, "about.title" | "dashboard.title" | "status.notFound">
> = {
  "/404": "status.notFound",
  "/about": "about.title",
  "/dashboard/$code": "dashboard.title",
};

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
    select: (state) =>
      state.matches.some(
        (match) => match._notFound || match.status === "notFound",
      )
        ? "/404"
        : (state.matches.at(-1)?.routeId ?? ""),
  });
  const pageTitle = pageTitles[routeId];
  const appName = t("header.appName");

  return (
    <html lang={i18n.resolvedLanguage ?? "fi"}>
      <head>
        <HeadContent />
        <title>
          {hydrated && pageTitle ? `${t(pageTitle)} | ${appName}` : appName}
        </title>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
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
