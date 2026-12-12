import { type ComponentProps, useId } from "react";

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  hideLabel?: boolean;
  containerClassName?: string;
  error?: string | null;
  surface?: "tinted" | "white";
};

export function TextField({
  label,
  hideLabel = false,
  containerClassName = "",
  className = "",
  id,
  error,
  surface = "tinted",
  "aria-describedby": describedBy,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={`flex min-w-0 flex-col gap-2 ${containerClassName}`}>
      <label
        htmlFor={inputId}
        className={
          hideLabel
            ? "sr-only"
            : "text-[13px] leading-4.5 font-semibold text-ink"
        }
      >
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        aria-describedby={
          [describedBy, error ? errorId : null].filter(Boolean).join(" ") ||
          undefined
        }
        aria-invalid={error ? true : props["aria-invalid"]}
        className={`h-13 w-full min-w-0 rounded-[10px] border border-transparent px-4 text-sm leading-5 text-ink placeholder:text-hint focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-invalid:border-danger aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:outline-danger ${surface === "white" ? "bg-white" : "bg-field"} ${className}`}
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-sm leading-normal text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
