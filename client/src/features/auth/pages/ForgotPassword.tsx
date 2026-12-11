import { Link } from "react-router";
import { FiMail } from "react-icons/fi";
import { buttonClass } from "../../../components/ui/buttonStyles";
import * as authService from "../services/authService";
import { useAuthForm } from "../hooks/useAuthForm";
import { validateEmail } from "../validation";
import AuthCard from "../components/AuthCard";
import FormField from "../components/FormField";
import { FormAlert } from "../components/FormMessages";
import ServerDownNotice from "../components/ServerDownNotice";
import { useAuth } from "../useAuth";
import { busy, formFields, textLink } from "../components/authStyles";

const backToLogin = (
  <Link to="/login" className={textLink}>
    Back to log in
  </Link>
);

// /forgot-password — asks for an email and sends a reset link. The answer
// is the same whether or not the email has an account, so the page can't
// be used to find out who is registered.
function ForgotPassword() {
  const { unreachable } = useAuth();
  const form = useAuthForm({
    initial: { email: "" },
    validate: (v) => ({ email: validateEmail(v.email) }),
    onSubmit: (v) => authService.requestPasswordReset(v.email),
  });

  if (form.succeeded) {
    return (
      <AuthCard
        key="sent"
        title="Check Your Email"
        footer={backToLogin}
        focusTitle
      >
        <div className="flex gap-3 rounded-[10px] bg-surface-200 p-4 text-[15px] text-light-200">
          <FiMail aria-hidden="true" className="mt-1 flex-none text-green-0" />
          <p>
            If there is an account registered to{" "}
            <span className="font-medium break-words text-light-0">
              {form.values.email.trim()}
            </span>
            , we&apos;ve sent a link to reset your password. It may take a few
            minutes to arrive.
          </p>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter the email you signed up with and we'll send you a link to reset it."
      footer={backToLogin}
    >
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        {/* Disabled together while the server can't be reached. */}
        <fieldset disabled={unreachable} className={formFields}>
          <FormField
            label="Email"
            type="email"
            autoComplete="email"
            {...form.field("email")}
          />
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", `w-full ${busy}`)}
          >
            {form.submitting ? "Sending…" : "Send reset link"}
          </button>
        </fieldset>
        <ServerDownNotice action="request a reset link" />
      </form>
    </AuthCard>
  );
}

export default ForgotPassword;
