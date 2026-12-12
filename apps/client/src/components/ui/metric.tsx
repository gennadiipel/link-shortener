import type { ReactNode } from "react";

type MetricProps = {
  label: string;
  value: ReactNode;
  description: string;
  valueSize?: "default" | "large";
  accent?: boolean;
};

export function Metric({
  label,
  value,
  description,
  valueSize = "default",
  accent = false,
}: MetricProps) {
  return (
    <div className="flex min-w-0 flex-col gap-[5px]">
      <dt className="text-[13px] leading-5 font-semibold text-muted">
        {label}
      </dt>
      <dd className="flex min-w-0 flex-col gap-[5px]">
        <span
          className={`font-semibold wrap-anywhere ${valueSize === "large" ? "text-[34px] leading-[42px] tracking-[-0.025em]" : "text-[22px] leading-[1.35] tracking-[-0.015em] lg:leading-[42px]"} ${accent ? "text-accent" : "text-ink"}`}
        >
          {value}
        </span>
        <span className="text-[13px] leading-[19px] text-hint">
          {description}
        </span>
      </dd>
    </div>
  );
}
