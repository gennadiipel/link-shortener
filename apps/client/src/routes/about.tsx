import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "../components/page-intro";
import { PageLayout } from "../components/page-layout";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({ meta: [{ title: "About the project | Link Shortener" }] }),
});

function AboutPage() {
  return (
    <PageLayout>
      <PageIntro
        title="About the project"
        description="This tool creates a shortened link and gives you a dashboard with its destination, total clicks, and a private edit code."
        className="max-w-[760px]"
      />
      <div className="mt-8 grid gap-8 md:grid-cols-2 lg:gap-12">
        <section
          aria-labelledby="how-it-works"
          className="flex flex-col gap-3.5"
        >
          <div className="flex flex-col gap-1.5">
            <h2 id="how-it-works" className="section-title">
              How it works
            </h2>
            <p className="section-description">
              Create a link to share and use its dashboard to see how it’s
              doing.
            </p>
          </div>
          <ul className="flex list-disc flex-col gap-2 pl-4 text-sm leading-[22px] text-muted marker:text-accent">
            <li>Paste the full destination URL and select Shorten.</li>
            <li>Copy the shortened URL to share it.</li>
            <li>Save the private edit code to reopen the dashboard later.</li>
          </ul>
        </section>
        <section
          aria-labelledby="what-to-expect"
          className="flex flex-col gap-3.5"
        >
          <div className="flex flex-col gap-1.5">
            <h2 id="what-to-expect" className="section-title">
              What to expect
            </h2>
            <p className="section-description">
              Each dashboard is tied to a single shortened link.
            </p>
          </div>
          <ul className="flex list-disc flex-col gap-2 pl-4 text-sm leading-[22px] text-muted marker:text-accent">
            <li>Create and manage links without an account.</li>
            <li>Review the link’s destination and lifetime click count.</li>
            <li>Delete a link from its dashboard.</li>
          </ul>
        </section>
      </div>
    </PageLayout>
  );
}
