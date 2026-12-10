import { useLoaderData } from "react-router";
import { useAuth } from "../../../auth/useAuth";
import * as contentApi from "../../../content/contentApi";
import type { SubjectData } from "../loaders";
import { paths } from "../paths";
import { useNavigateWithNotice } from "../useNotice";
import FormPage from "../components/FormPage";
import SetForm from "../components/SetForm";

// /admin/content/:subjectSlug/new. Adds a draft set with no cards to the
// subject in the URL, then goes to the new set's page.
function NewSetPage() {
  const { subject } = useLoaderData<SubjectData>();
  const navigateWithNotice = useNavigateWithNotice();
  const { user } = useAuth();
  const subjectPath = paths.subject(subject.slug);

  return (
    <FormPage
      title="New Set"
      back={{ to: subjectPath, label: `Back to ${subject.name}` }}
      intro={
        <>
          Adding a set to{" "}
          <span className="font-semibold text-light-100">{subject.name}</span>.
          New sets start as drafts, so students won't see them until they're
          published.
        </>
      }
    >
      <SetForm
        defaultValues={{ title: "", description: "", status: "draft" }}
        withStatus={false}
        // Counted toward the admin's "Sets created" on their profile.
        save={(values) => contentApi.createSet(subject.id, values, user?.id)}
        onSaved={(set) =>
          navigateWithNotice(paths.set(subject.slug, set.slug), "Set created.")
        }
        submitLabel="Create set"
        busyLabel="Creating…"
        cancelTo={subjectPath}
      />
    </FormPage>
  );
}

export default NewSetPage;
