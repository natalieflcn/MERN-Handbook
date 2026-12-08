import { buttonClass } from "../../../components/ui/buttonStyles";
import type { User } from "../../auth/AuthContext";
import * as authApi from "../../auth/authApi";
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

function PasswordSection({ user }: { user: User }) {
  const form = useAuthForm({
    initial: { currentPassword: "", password: "", confirmPassword: "" },
    validate: (v) => ({
      currentPassword: validateCurrentPassword(v.currentPassword),
      password: validateNewPassword(v.password),
      confirmPassword: validateConfirmPassword(v.password, v.confirmPassword),
    }),
    onSubmit: (v) =>
      authApi.changePassword(user.id, v.currentPassword, v.password),
    clearOnSuccess: ["currentPassword", "password", "confirmPassword"],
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

export default PasswordSection;
