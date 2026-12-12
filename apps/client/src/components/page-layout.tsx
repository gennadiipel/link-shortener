import type { ReactNode } from "react";
import { AppHeader } from "./app-header";

export function PageLayout({
  children,
  tone = "default",
  centered = false,
}: {
  children: ReactNode;
  tone?: "default" | "workspace";
  centered?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main
        className={`flex-1 ${centered ? "flex" : ""} ${tone === "workspace" ? "bg-workspace" : "bg-white"}`}
      >
        <div
          className={`page-container ${centered ? "flex items-center py-12 md:pb-28" : "pt-10 pb-16 sm:pt-[86px] sm:pb-20"}`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
