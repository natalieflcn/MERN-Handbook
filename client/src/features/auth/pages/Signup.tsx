import { Link } from "react-router";
import { buttonClass } from "../../../components/ui/buttonStyles";
import { useAuth } from "../useAuth";
import * as authService from "../services/authService";
import { useAuthForm } from "../hooks/useAuthForm";
import {
  MIN_PASSWORD_LENGTH,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validateNewPassword,
} from "../validation";
import AuthCard from "../components/AuthCard";
import FormField from "../components/FormField";
import PasswordField from "../components/PasswordField";
import { FormAlert } from "../components/FormMessages";
import ServerDownNotice from "../components/ServerDownNotice";
import { busy, formFields, textLink } from "../components/authStyles";

// /signup — creates a student account and logs it in. GuestOnly then sends
// the new student to Study, since their Dashboard has nothing to show yet. (Admin accounts are only made by
// other admins, in Account Settings.)
function Signup() {
  const { login, unreachable } = useAuth();
  const form = useAuthForm({
    initial: { name: "", email: "", password: "", confirmPassword: "" },
    validate: (v) => ({
      name: validateName(v.name),
      email: validateEmail(v.email),
      password: validateNewPassword(v.password),
      confirmPassword: validateConfirmPassword(v.password, v.confirmPassword),
    }),
    onSubmit: async (v) =>
      login(await authService.signup(v.name, v.email, v.password)),
  });

  return (
    <AuthCard
      title="Create an account"
      description="Browse all questions, save your test scores, and track your progress."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className={textLink}>
            Log in
          </Link>
        </>
      }
    >
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        {/* Disabled together while the server can't be reached. */}
        <fieldset disabled={unreachable} className={formFields}>
          <FormField label="Name" autoComplete="name" {...form.field("name")} />
          <FormField
            label="Email"
            type="email"
            autoComplete="email"
            {...form.field("email")}
          />
          <PasswordField
            label="Password"
            autoComplete="new-password"
            hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
            {...form.field("password")}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            {...form.field("confirmPassword")}
          />
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", `w-full ${busy}`)}
          >
            {form.submitting ? "Creating account…" : "Create account"}
          </button>
        </fieldset>
        <ServerDownNotice action="sign up" />
      </form>
    </AuthCard>
  );
}

export default Signup;
