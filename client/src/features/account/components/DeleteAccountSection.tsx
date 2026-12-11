import { useId, useRef } from "react";
import { useNavigate } from "react-router";
import { buttonClass } from "../../../components/ui/buttonStyles";
import type { User } from "../../auth/AuthContext";
import * as accountService from "../services/accountService";
import { useAuthForm } from "../../auth/hooks/useAuthForm";
import { validateCurrentPassword } from "../../auth/validation";
import PasswordField from "../../auth/components/PasswordField";
import { FormAlert } from "../../auth/components/FormMessages";
import { busy } from "../../auth/components/authStyles";
import SettingsSection from "./SettingsSection";

// Deletes the account for good. The button only opens a confirmation
// <dialog> (showModal: focus moves in and stays, Esc closes it, focus
// returns to the button), and the dialog asks for the password, so one
// stray click can't delete anything.
//
// Once deleted, it goes to /logout, which clears the session and lands on
// the guest home page.
function DeleteAccountSection({ user }: { user: User }) {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const form = useAuthForm({
    initial: { password: "" },
    validate: (v) => ({ password: validateCurrentPassword(v.password) }),
    onSubmit: async (v) => {
      await accountService.deleteAccount(v.password);
      navigate("/logout", { replace: true });
    },
  });

  return (
    <SettingsSection
      title="Delete Account"
      tone="danger"
      // Admins have no study or test history; what they lose is access.
      description={
        user.role === "admin"
          ? "Permanently delete your account and remove your access to creating flashcard sets and managing users."
          : "Permanently delete your account and everything saved with it, including your test history, scores and study activity. This can't be undone."
      }
    >
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={buttonClass("danger")}
      >
        Delete account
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
              Delete your account?
            </h2>
            <p id={descriptionId} className="mt-2 text-[15px]">
              Your account, test history, scores and study activity will be
              deleted for good. Enter your password to confirm.
            </p>
          </div>
          <FormAlert message={form.formError} />
          <PasswordField
            label="Password"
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
              {form.submitting ? "Deleting…" : "Delete account"}
            </button>
          </div>
        </form>
      </dialog>
    </SettingsSection>
  );
}

export default DeleteAccountSection;
