import { useRevalidator } from "react-router";
import { buttonClass } from "../../../../components/ui/buttonStyles";
import * as authApi from "../../../auth/mockUsersApi";
import type { StudentSummary } from "../../../auth/mockUsersApi";
import { useAuthForm } from "../../../auth/hooks/useAuthForm";
import { validateEmail, validateName } from "../../../auth/validation";
import FormField from "../../../auth/components/FormField";
import { FormAlert, FormStatus } from "../../../auth/components/FormMessages";
import { busy } from "../../../auth/components/authStyles";
import SettingsSection from "../../../account/components/SettingsSection";
import { joinedFormat } from "../joinedFormat";

// An admin editing a student's name and email, like the student's own
// Profile in Account Settings. An email another account uses shows under
// the Email field. After saving, the loader runs again so the page's
// title shows the new name.
function StudentProfileSection({ student }: { student: StudentSummary }) {
  const revalidator = useRevalidator();
  const form = useAuthForm({
    initial: { name: student.name, email: student.email },
    validate: (v) => ({
      name: validateName(v.name, "other"),
      email: validateEmail(v.email),
    }),
    onSubmit: async (v) => {
      await authApi.updateStudent(student.id, v.name, v.email);
      await revalidator.revalidate();
    },
  });

  return (
    <SettingsSection title="Profile">
      <form
        onSubmit={form.handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormAlert message={form.formError} />
        <FormField label="Name" autoComplete="off" {...form.field("name")} />
        <FormField
          label="Email"
          type="email"
          autoComplete="off"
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
          <FormStatus message={form.succeeded ? "Saved." : null} />
        </div>
      </form>

      {/* Read-only, under a line, as in Account Settings' Profile. */}
      <dl className="mt-6 flex gap-2 border-t border-line-200 pt-5 text-[14px]">
        <dt className="text-muted-100">Joined</dt>
        <dd className="text-light-0">
          <time dateTime={new Date(student.joinedAt).toISOString()}>
            {joinedFormat.format(student.joinedAt)}
          </time>
        </dd>
      </dl>
    </SettingsSection>
  );
}

export default StudentProfileSection;
