import { useState } from "react";
import { buttonClass } from "../../../components/ui/buttonStyles";
import * as userService from "../../admin/users/services/userService";
import { useAuthForm } from "../../auth/hooks/useAuthForm";
import {
  MIN_PASSWORD_LENGTH,
  validateConfirmPassword,
  validateEmail,
  validateNewPassword,
} from "../../auth/validation";
import FormField from "../../auth/components/FormField";
import PasswordField from "../../auth/components/PasswordField";
import { FormAlert, FormStatus } from "../../auth/components/FormMessages";
import { busy } from "../../auth/components/authStyles";
import SettingsSection from "./SettingsSection";

// Admins only. Signup only makes students, so this is the one way a new
// admin account comes to exist. The new admin logs in with this email and
// password, then sets their name in their own Account Settings.
function CreateAdminSection() {
  // The email of the account just made, for the "Created" message (the
  // field itself is cleared by then).
  const [created, setCreated] = useState("");
  const form = useAuthForm({
    initial: { email: "", password: "", confirmPassword: "" },
    validate: (v) => ({
      email: validateEmail(v.email),
      password: validateNewPassword(v.password),
      confirmPassword: validateConfirmPassword(v.password, v.confirmPassword),
    }),
    onSubmit: async (v) => {
      const admin = await userService.createAdmin(v.email, v.password);
      setCreated(admin.email);
    },
    clearOnSuccess: ["email", "password", "confirmPassword"],
  });

  return (
    <SettingsSection
      title="Create Admin Account"
      description="Give another person admin access. They log in with the email and password you set here."
    >
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        <FormField
          label="Admin email"
          type="email"
          autoComplete="off"
          {...form.field("email")}
        />
        <PasswordField
          label="Admin password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          {...form.field("password")}
        />
        <PasswordField
          label="Confirm admin password"
          autoComplete="new-password"
          {...form.field("confirmPassword")}
        />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", busy)}
          >
            {form.submitting ? "Creating…" : "Create admin"}
          </button>
          <FormStatus
            message={
              form.succeeded ? `Admin account created for ${created}.` : null
            }
          />
        </div>
      </form>
    </SettingsSection>
  );
}

export default CreateAdminSection;
