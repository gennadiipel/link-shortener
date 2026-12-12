import { type ReactNode, useId } from "react";

type FormSectionProps = {
  id?: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function FormSection({
  id,
  title,
  description,
  children,
}: FormSectionProps) {
  const headingId = useId();

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="grid min-w-0 scroll-mt-6 items-start gap-4 lg:grid-cols-[312px_minmax(0,1fr)] lg:gap-12"
    >
      <div className="flex flex-col gap-2">
        <h2 id={headingId} className="section-title">
          {title}
        </h2>
        <p className="section-description">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  );
}
