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
  children,
}: FormShellProps) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-7"
    >
      <FormAlert message={formError} />
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          aria-disabled={submitting || undefined}
          className={buttonClass("primary", busy)}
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
