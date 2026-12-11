import { useLoaderData } from "react-router";
import * as contentService from "../services/contentService";
import type { SubjectData } from "../loaders";
import { paths } from "../paths";
import { useNavigateWithNotice } from "../useNotice";
import FormPage from "../components/FormPage";
import SubjectForm from "../components/SubjectForm";

// /admin/content/:subjectSlug/edit. Name, description and status, starting
// with the saved values; saving goes to the subject's page. A new name
// gives the subject a new slug, so that page is at its new URL.
function EditSubjectPage() {
  const { subject } = useLoaderData<SubjectData>();
  const navigateWithNotice = useNavigateWithNotice();
  const subjectPath = paths.subject(subject.slug);

  return (
    <FormPage
      title={`Edit ${subject.name}`}
      back={{ to: subjectPath, label: `Back to ${subject.name}` }}
      intro="Only published subjects are shown to students and guests."
    >
      <SubjectForm
        defaultValues={{
          name: subject.name,
          description: subject.description,
          status: subject.status,
        }}
        withStatus
        save={(values) => contentService.updateSubject(subject.slug, values)}
        onSaved={(saved) =>
          navigateWithNotice(paths.subject(saved.slug), "Changes saved.")
        }
        submitLabel="Save changes"
        busyLabel="Saving…"
        cancelTo={subjectPath}
      />
    </FormPage>
  );
}

export default EditSubjectPage;
