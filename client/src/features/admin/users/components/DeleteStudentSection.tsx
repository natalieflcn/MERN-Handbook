import { useId, useRef } from "react";
import { buttonClass } from "../../../../components/ui/buttonStyles";
import * as authApi from "../../../auth/mockUsersApi";
import type { StudentSummary } from "../../../auth/mockUsersApi";
import { useAuth } from "../../../auth/useAuth";
import { useAuthForm } from "../../../auth/hooks/useAuthForm";
import { validateCurrentPassword } from "../../../auth/validation";
import PasswordField from "../../../auth/components/PasswordField";
import { FormAlert } from "../../../auth/components/FormMessages";
import { busy } from "../../../auth/components/authStyles";
import SettingsSection from "../../../account/components/SettingsSection";
import { useNavigateWithNotice } from "../../content/useNotice";
import { usersPaths } from "../paths";

// Deletes a student's account and history for good, like Delete Account
// does for your own: the button only opens a confirmation <dialog>, and
// the dialog asks for the admin's OWN password. Afterwards it goes back to
// the Users list, which says "Deleted {name}."
function DeleteStudentSection({ student }: { student: StudentSummary }) {
  const { user: admin } = useAuth();
  const navigateWithNotice = useNavigateWithNotice();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const form = useAuthForm({
    initial: { password: "" },
    validate: (v) => ({ password: validateCurrentPassword(v.password) }),
    onSubmit: async (v) => {
      // The admin routes only let a logged-in admin here.
      await authApi.deleteStudent(admin?.id ?? "", v.password, student.id);
      navigateWithNotice(usersPaths.users, `Deleted ${student.name}.`);
    },
  });

  return (
    <SettingsSection
      title="Delete Student"
      tone="danger"
      description="Permanently delete this student's account and everything saved with it, including their test history, scores and study activity. This can't be undone."
    >
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={buttonClass("danger")}
      >
        Delete student
      </button>

      {/* The content sits in an inner box with the padding, so a click
          whose target is the <dialog> itself can only be on the backdrop. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        // However it's closed (Cancel, Esc, the backdrop), the typed
        // password and any error are cleared for next time.
        onClose={form.reset}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] border border-red-edge bg-surface-100 text-light-200 backdrop:bg-dark-200/75"
      >
        <form
          onSubmit={form.handleSubmit}
          noValidate
          className="flex flex-col gap-7 p-6 sm:p-9"
        >
          <div>
            <h2
              id={titleId}
              className="font-display text-xl font-semibold text-light-0"
            >
              Delete {student.name}?
            </h2>
            <p id={descriptionId} className="mt-2 text-[15px]">
              Their account, test history, scores and study activity will be
              deleted for good. Enter your password to confirm.
            </p>
          </div>
          <FormAlert message={form.formError} />
          <PasswordField
            label="Your password"
            autoComplete="current-password"
            {...form.field("password")}
          />
          <div className="flex flex-wrap justify-end gap-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={buttonClass("secondary")}
            >
              Cancel
            </button>
            <button
              type="submit"
              aria-disabled={form.submitting || undefined}
              className={buttonClass("danger", busy)}
            >
              {form.submitting ? "Deleting…" : "Delete student"}
            </button>
          </div>
        </form>
      </dialog>
    </SettingsSection>
  );
}

export default DeleteStudentSection;
