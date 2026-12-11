import { Link } from "react-router";
import { buttonClass } from "../../../components/ui/buttonStyles";
import { useAuth } from "../useAuth";
import * as authService from "../services/authService";
import { useAuthForm } from "../hooks/useAuthForm";
import { validateCurrentPassword, validateEmail } from "../validation";
import AuthCard from "../components/AuthCard";
import FormField from "../components/FormField";
import PasswordField from "../components/PasswordField";
import { FormAlert } from "../components/FormMessages";
import ServerDownNotice from "../components/ServerDownNotice";
import { busy, formFields, textLink } from "../components/authStyles";

// /login — email and password. Once login() sets the user, GuestOnly
// redirects: back to the page that sent the guest here, or to their home.
function Login() {
  const { login, unreachable } = useAuth();
  const form = useAuthForm({
    initial: { email: "", password: "" },
    validate: (v) => ({
      email: validateEmail(v.email),
      password: validateCurrentPassword(v.password),
    }),
    onSubmit: async (v) => login(await authService.login(v.email, v.password)),
  });

  return (
    <AuthCard
      title="Log in"
      description="Welcome back. Pick up where you left off."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to="/signup" className={textLink}>
            Sign up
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
          <FormField
            label="Email"
            type="email"
            autoComplete="email"
            {...form.field("email")}
          />
          <div>
            <PasswordField
              label="Password"
              autoComplete="current-password"
              {...form.field("password")}
            />
            <p className="mt-2 text-right text-[14px]">
              <Link to="/forgot-password" className={textLink}>
                Forgot password?
              </Link>
            </p>
          </div>
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", `w-full ${busy}`)}
          >
            {form.submitting ? "Logging in…" : "Log in"}
          </button>
        </fieldset>
        <ServerDownNotice action="log in" />
      </form>
    </AuthCard>
  );
}

export default Login;
