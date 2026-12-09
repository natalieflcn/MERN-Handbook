import { useId } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { input } from "../../../auth/components/authStyles";

interface ContentFieldProps {
  label: string;
  // What register("name", rules) returned: name, onChange, onBlur and ref.
  registration: UseFormRegisterReturn;
  error?: string;
  hint?: string;
  // A textarea for longer text (descriptions), else a one-line input.
  multiline?: boolean;
}

// FormField for React Hook Form: the same label, hint and error, linked
// with aria-describedby, but the input is uncontrolled and registered
// with the form instead of taking value and onChange.
function ContentField({
  label,
  registration,
  error,
  hint,
  multiline = false,
}: ContentFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  const shared = {
    id: inputId,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    ...registration,
  };

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-[14px] font-medium text-light-100"
      >
        {label}
      </label>
      <div className="mt-1.5">
        {multiline ? (
          <textarea {...shared} rows={3} className={`${input} py-2.5`} />
        ) : (
          <input {...shared} type="text" className={input} />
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

export default ContentField;
