import { useLoaderData } from "react-router";
import * as contentService from "../services/contentService";
import type { SetData } from "../loaders";
import { paths } from "../paths";
import { useNavigateWithNotice } from "../useNotice";
import FormPage from "../components/FormPage";
import SetForm from "../components/SetForm";

// /admin/content/:subjectSlug/:setSlug/edit. Name, description and status,
// starting with the saved values; saving goes to the set's page. A new name
// gives the set a new slug, so that page is at its new URL.
function EditSetPage() {
  const { subject, set } = useLoaderData<SetData>();
  const navigateWithNotice = useNavigateWithNotice();
  const setPath = paths.set(subject.slug, set.slug);

  return (
    <FormPage
      title={`Edit ${set.name}`}
      back={{ to: setPath, label: `Back to ${set.name}` }}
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
          name: set.name,
          description: set.description,
          status: set.status,
        }}
        withStatus
        save={(values) =>
          contentService.updateSet(subject.slug, set.slug, values)
        }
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
