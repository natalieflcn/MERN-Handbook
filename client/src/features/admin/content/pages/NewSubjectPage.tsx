import * as contentService from "../services/contentService";
import { paths } from "../paths";
import { useNavigateWithNotice } from "../useNotice";
import FormPage from "../components/FormPage";
import SubjectForm from "../components/SubjectForm";

// /admin/content/new. Creates a draft subject with no sets, then goes to
// its page.
function NewSubjectPage() {
  const navigateWithNotice = useNavigateWithNotice();

  return (
    <FormPage
      title="New Subject"
      back={{ to: paths.subjects, label: "Back to Subjects" }}
      intro="New subjects start as drafts, so students won't see them until they're published."
    >
      <SubjectForm
        defaultValues={{ name: "", description: "", status: "draft" }}
        withStatus={false}
        save={contentService.createSubject}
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
