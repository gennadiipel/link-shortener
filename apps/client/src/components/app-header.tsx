import { Link } from "@tanstack/react-router";

export function AppHeader() {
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
          Lapin AMK link shortener
        </Link>
        <nav aria-label="Main navigation">
          <Link
            to="/about"
            activeOptions={{ exact: true }}
            className="group inline-flex items-center gap-2 rounded-sm text-sm leading-5 font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            About the project
            <span
              aria-hidden="true"
              className="text-base group-data-[status=active]:hidden"
            >
              →
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
