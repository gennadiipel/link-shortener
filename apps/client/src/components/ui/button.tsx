import type { ComponentProps } from "react";

const variants = {
  primary:
    "bg-primary text-white enabled:not-aria-disabled:hover:bg-primary-hover",
  secondary:
    "bg-mint text-primary enabled:not-aria-disabled:hover:bg-mint-hover",
  danger:
    "bg-danger-surface text-danger enabled:not-aria-disabled:hover:bg-danger-hover",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
};

export function Button({
  className = "",
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex h-13 shrink-0 cursor-pointer items-center justify-center rounded-[10px] px-[22px] text-sm leading-5 font-semibold whitespace-nowrap outline-none transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-default ${variants[variant]} ${className}`}
    />
  );
}
