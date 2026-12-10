import { useAuth } from "../../../auth/useAuth";
import * as contentApi from "../../../content/contentApi";
import { paths } from "../paths";
import { useNavigateWithNotice } from "../useNotice";
import FormPage from "../components/FormPage";
import SubjectForm from "../components/SubjectForm";

// /admin/content/new. Creates a draft subject with no sets, then goes to
// its page.
function NewSubjectPage() {
  const navigateWithNotice = useNavigateWithNotice();
  const { user } = useAuth();

  return (
    <FormPage
      title="New Subject"
      back={{ to: paths.subjects, label: "Back to Subjects" }}
      intro="New subjects start as drafts, so students won't see them until they're published."
    >
      <SubjectForm
        defaultValues={{ name: "", description: "", status: "draft" }}
        withStatus={false}
        // Counted toward the admin's "Subjects created" on their profile.
        save={(values) => contentApi.createSubject(values, user?.id)}
        onSaved={(subject) =>
          navigateWithNotice(paths.subject(subject.slug), "Subject created.")
        }
        submitLabel="Create subject"
        busyLabel="Creating…"
        cancelTo={paths.subjects}
      />
    </FormPage>
  );
}

export default NewSubjectPage;
