import { buttonClass } from "../../../components/ui/buttonStyles";
import type { User } from "../../auth/AuthContext";
import { useAuth } from "../../auth/useAuth";
import * as accountService from "../services/accountService";
import { useAuthForm } from "../../auth/hooks/useAuthForm";
import { validateEmail, validateName } from "../../auth/validation";
import FormField from "../../auth/components/FormField";
import { FormAlert, FormStatus } from "../../auth/components/FormMessages";
import { busy } from "../../auth/components/authStyles";
import SettingsSection from "./SettingsSection";

const joinedFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

// The user's name and email, edited together and saved with one button,
// then when they joined (read-only). The fields start filled in with the
// current values, and keep the saved ones afterwards.
function ProfileSection({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const form = useAuthForm({
    initial: { name: user.name, email: user.email },
    validate: (v) => ({
      name: validateName(v.name),
      email: validateEmail(v.email),
    }),
    onSubmit: async (v) =>
      updateUser(await accountService.updateProfile(v.name, v.email)),
  });

  return (
    <SettingsSection title="Profile">
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        <FormField label="Name" autoComplete="name" {...form.field("name")} />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          {...form.field("email")}
        />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            aria-disabled={form.submitting || undefined}
            className={buttonClass("primary", busy)}
          >
            {form.submitting ? "Saving…" : "Save changes"}
          </button>
          <FormStatus message={form.succeeded ? "Profile saved." : null} />
        </div>
      </form>

      <dl className="mt-6 flex gap-2 border-t border-line-200 pt-5 text-[14px]">
        <dt className="text-muted-100">Joined</dt>
        <dd className="text-light-0">{joinedFormat.format(user.joinedAt)}</dd>
      </dl>
    </SettingsSection>
  );
}

export default ProfileSection;
