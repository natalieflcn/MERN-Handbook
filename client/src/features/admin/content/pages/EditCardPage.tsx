import { useLoaderData, useLocation } from "react-router";
import * as contentApi from "../../../content/contentApi";
import type { CardData } from "../loaders";
import { paths } from "../paths";
import { useNavigateWithNotice, type ContentNavState } from "../useNotice";
import FormPage from "../components/FormPage";
import CardForm from "../components/CardForm";

// /admin/content/:subjectSlug/:setSlug/cards/:cardId/edit. The question and
// answer, starting with the saved ones. Saving goes back to the set's
// page, on the page of cards this one was opened from.
function EditCardPage() {
  const { subject, set, card } = useLoaderData<CardData>();
  const navigateWithNotice = useNavigateWithNotice();
  const page = (useLocation().state as ContentNavState | null)?.page;
  const setPath = paths.set(subject.slug, set.slug);

  return (
    <FormPage
      title="Edit Card"
      back={{ to: setPath, label: `Back to ${set.title}` }}
      intro={
        <>
          A card in{" "}
          <span className="font-semibold text-light-100">{set.title}</span>.
        </>
      }
    >
      <CardForm
        defaultValues={{ question: card.question, answer: card.answer }}
        save={(values) =>
          contentApi.updateCard(subject.id, set.id, card.id, values)
        }
        onSaved={() => navigateWithNotice(setPath, "Card saved.", { page })}
        submitLabel="Save changes"
        busyLabel="Saving…"
        cancelTo={setPath}
      />
    </FormPage>
  );
}

export default EditCardPage;
