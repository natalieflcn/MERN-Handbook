import { buttonClass } from "../../../components/ui/buttonStyles";
import * as accountService from "../services/accountService";
import { useAuthForm } from "../../auth/hooks/useAuthForm";
import {
  MIN_PASSWORD_LENGTH,
  validateConfirmPassword,
  validateCurrentPassword,
  validateNewPassword,
} from "../../auth/validation";
import PasswordField from "../../auth/components/PasswordField";
import { FormAlert, FormStatus } from "../../auth/components/FormMessages";
import { busy } from "../../auth/components/authStyles";
import SettingsSection from "./SettingsSection";

function PasswordSection() {
  const form = useAuthForm({
    initial: { currentPassword: "", newPassword: "", confirmPassword: "" },
    validate: (v) => ({
      currentPassword: validateCurrentPassword(v.currentPassword),
      newPassword: validateNewPassword(v.newPassword),
      confirmPassword: validateConfirmPassword(
        v.newPassword,
        v.confirmPassword,
      ),
    }),
    onSubmit: (v) =>
      accountService.changePassword(v.currentPassword, v.newPassword),
    clearOnSuccess: ["currentPassword", "newPassword", "confirmPassword"],
  });

  return (
    <SettingsSection title="Password">
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          {...form.field("currentPassword")}
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          {...form.field("newPassword")}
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

export default PasswordSection;
