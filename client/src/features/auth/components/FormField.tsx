import { useId, type ReactNode } from "react";

export interface FormFieldProps {
  label: string;
  // Also the input's name, which useAuthForm uses to focus it.
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // Help that is always shown, e.g. "At least 8 characters."
  hint?: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  // Shown inside the input, at its right edge (PasswordField's Show button).
  trailing?: ReactNode;
}

const input =
  "min-h-11 w-full rounded-[10px] border border-line-300 bg-surface-200 px-3.5 text-[15px] text-light-0 hover:border-muted-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-invalid:border-red-50 motion-safe:transition-colors";

// A labelled text input with an optional hint and error under it. Both are
// linked with aria-describedby, so a screen reader reads them with the
// field, and aria-invalid marks the field while it has an error.
function FormField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  type = "text",
  autoComplete,
  trailing,
}: FormFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-[14px] font-medium text-light-100"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${input} ${trailing ? "pr-18" : ""}`}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-1.5 flex items-center">
            {trailing}
          </div>
        )}
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 text-[13px] text-muted-200">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-[14px] text-red-0">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;
