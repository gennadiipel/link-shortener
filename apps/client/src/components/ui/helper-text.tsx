import type { ComponentProps } from "react";

export function HelperText({ children, ...props }: ComponentProps<"p">) {
  return (
    <p {...props} className="text-[13px] leading-5 text-hint">
      {children}
    </p>
  );
}
