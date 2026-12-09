import { useLoaderData } from "react-router";
import * as contentApi from "../../../content/contentApi";
import type { SetData } from "../loaders";
import { paths } from "../paths";
import { useNavigateWithNotice } from "../useNotice";
import FormPage from "../components/FormPage";
import SetForm from "../components/SetForm";

// /admin/content/:subjectSlug/:setSlug/edit. Title, description and status,
// starting with the saved values; saving goes to the set's page. A new title
// gives the set a new slug, so that page is at its new URL.
function EditSetPage() {
  const { subject, set } = useLoaderData<SetData>();
  const navigateWithNotice = useNavigateWithNotice();
  const setPath = paths.set(subject.slug, set.slug);

  return (
    <FormPage
      title={`Edit ${set.title}`}
      back={{ to: setPath, label: `Back to ${set.title}` }}
      intro={
        <>
          A set in{" "}
          <span className="font-semibold text-light-100">{subject.name}</span>.
          Only published sets are shown to students and guests.
        </>
      }
    >
      <SetForm
        defaultValues={{
          title: set.title,
          description: set.description,
          status: set.status,
        }}
        withStatus
        save={(values) => contentApi.updateSet(subject.id, set.id, values)}
        onSaved={(saved) =>
          navigateWithNotice(
            paths.set(subject.slug, saved.slug),
            "Changes saved.",
          )
        }
        submitLabel="Save changes"
        busyLabel="Saving…"
        cancelTo={setPath}
      />
    </FormPage>
  );
}

export default EditSetPage;
