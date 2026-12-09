import type { FormEvent, ReactNode } from "react";
import ButtonLink from "../../../../components/ui/ButtonLink";
import { buttonClass } from "../../../../components/ui/buttonStyles";
import { busy } from "../../../auth/components/authStyles";
import { FormAlert } from "../../../auth/components/FormMessages";

interface FormShellProps {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  formError: string | null;
  submitting: boolean;
  // "Create subject" / "Save changes", and "Creating…" / "Saving…".
  submitLabel: string;
  busyLabel: string;
  // Where Cancel goes: the page this form was opened from.
  cancelTo: string;
  // Beside the buttons, e.g. New Card's "Card added." message.
  status?: ReactNode;
  // Locks the fields and Save, e.g. New Card once the set is full. Cancel
  // still works.
  disabled?: boolean;
  children: ReactNode;
}

// The panel every content form sits in: a form-wide error at the top, the
// fields, then Save and Cancel. Fields come from the form (ContentField,
// StatusField).
function FormShell({
  onSubmit,
  formError,
  submitting,
  submitLabel,
  busyLabel,
  cancelTo,
  status,
  disabled = false,
  children,
}: FormShellProps) {
  return (
    <form
      // Enter in a field can't submit a disabled form either.
      onSubmit={disabled ? (e) => e.preventDefault() : onSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-7"
    >
      <FormAlert message={formError} />
      {/* A disabled fieldset disables every field inside it, so nothing
          can be typed. */}
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-5">
        {children}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          // aria-disabled rather than disabled, so a Save button that was
          // just used to add the set's last card keeps focus.
          aria-disabled={submitting || disabled || undefined}
          className={buttonClass(
            "primary",
            disabled
              ? "aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
              : busy,
          )}
        >
          {submitting ? busyLabel : submitLabel}
        </button>
        <ButtonLink to={cancelTo} variant="secondary">
          Cancel
        </ButtonLink>
        {status}
      </div>
    </form>
  );
}

export default FormShell;
