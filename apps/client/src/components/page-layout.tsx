import type { ReactNode } from "react";
import { AppHeader } from "./app-header";

export function PageLayout({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "dashboard";
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main
        className={`flex-1 ${tone === "dashboard" ? "bg-workspace" : "bg-white"}`}
      >
        <div className="page-container pt-10 pb-16 sm:pt-[86px] sm:pb-20">
          {children}
        </div>
      </main>
    </div>
  );
}
