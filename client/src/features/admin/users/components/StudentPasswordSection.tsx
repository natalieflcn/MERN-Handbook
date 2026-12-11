import { buttonClass } from "../../../../components/ui/buttonStyles";
import * as authApi from "../../../auth/mockUsersApi";
import type { StudentSummary } from "../../../auth/mockUsersApi";
import { useAuthForm } from "../../../auth/hooks/useAuthForm";
import {
  MIN_PASSWORD_LENGTH,
  validateConfirmPassword,
  validateNewPassword,
} from "../../../auth/validation";
import PasswordField from "../../../auth/components/PasswordField";
import { FormAlert, FormStatus } from "../../../auth/components/FormMessages";
import { busy } from "../../../auth/components/authStyles";
import SettingsSection from "../../../account/components/SettingsSection";

// An admin setting a student's password, like Account Settings' Password
// form without the current password (the admin doesn't know it). Both
// fields empty again after saving.
function StudentPasswordSection({ student }: { student: StudentSummary }) {
  const form = useAuthForm({
    initial: { password: "", confirmPassword: "" },
    validate: (v) => ({
      password: validateNewPassword(v.password),
      confirmPassword: validateConfirmPassword(
        v.password,
        v.confirmPassword,
        "other",
      ),
    }),
    onSubmit: (v) => authApi.setStudentPassword(student.id, v.password),
    clearOnSuccess: ["password", "confirmPassword"],
  });

  return (
    <SettingsSection
      title="Password"
      description="Set a new password for this student."
    >
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          {...form.field("password")}
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          {...form.field("confirmPassword")}
        />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", busy)}
          >
            {form.submitting ? "Saving…" : "Change password"}
          </button>
          <FormStatus message={form.succeeded ? "Password changed." : null} />
        </div>
      </form>
    </SettingsSection>
  );
}

export default StudentPasswordSection;
