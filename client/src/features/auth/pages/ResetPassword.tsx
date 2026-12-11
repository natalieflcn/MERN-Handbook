import { Link, useSearchParams } from "react-router";
import { buttonClass } from "../../../components/ui/buttonStyles";
import ButtonLink from "../../../components/ui/ButtonLink";
import * as authService from "../services/authService";
import { useAuthForm } from "../hooks/useAuthForm";
import {
  MIN_PASSWORD_LENGTH,
  validateConfirmPassword,
  validateNewPassword,
} from "../validation";
import AuthCard from "../components/AuthCard";
import PasswordField from "../components/PasswordField";
import { FormAlert } from "../components/FormMessages";
import ServerDownNotice from "../components/ServerDownNotice";
import { useAuth } from "../useAuth";
import { busy, formFields, textLink } from "../components/authStyles";

const backToLogin = (
  <Link to="/login" className={textLink}>
    Back to log in
  </Link>
);

// /reset-password?token=… — the page a reset email links to. The token
// says which reset this is; without one the link is broken, so there's
// nothing to submit.
function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  if (!token) {
    return (
      <AuthCard
        title="Link Invalid"
        description="This password reset link is invalid or has expired."
        footer={backToLogin}
      >
        <ButtonLink to="/forgot-password" className="w-full">
          Request a new link
        </ButtonLink>
      </AuthCard>
    );
  }

  return <ResetForm token={token} />;
}

// Its own component so the form's hooks only run when there's a token.
function ResetForm({ token }: { token: string }) {
  const { unreachable } = useAuth();
  const form = useAuthForm({
    initial: { password: "", confirmPassword: "" },
    validate: (v) => ({
      password: validateNewPassword(v.password),
      confirmPassword: validateConfirmPassword(v.password, v.confirmPassword),
    }),
    onSubmit: (v) => authService.resetPassword(token, v.password),
  });

  if (form.succeeded) {
    return (
      <AuthCard
        key="done"
        focusTitle
        title="Password reset"
        description="Your password has been changed. Log in with your new password."
      >
        <ButtonLink to="/login" className="w-full">
          Log in
        </ButtonLink>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset Your Password"
      description="Choose a new password for your account."
    >
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        {/* Disabled together while the server can't be reached. */}
        <fieldset disabled={unreachable} className={formFields}>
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
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", `w-full ${busy}`)}
          >
            {form.submitting ? "Resetting…" : "Reset password"}
          </button>
        </fieldset>
        <ServerDownNotice action="reset your password" />
      </form>
    </AuthCard>
  );
}

export default ResetPassword;
