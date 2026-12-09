import { useLoaderData } from "react-router";
import { FormStatus } from "../../../auth/components/FormMessages";
import * as contentApi from "../../../content/contentApi";
import { MAX_CARDS_PER_SET } from "../../../content/types";
import type { SetData } from "../loaders";
import { paths } from "../paths";
import FormPage from "../components/FormPage";
import CardForm from "../components/CardForm";

// /admin/content/:subjectSlug/:setSlug/cards/new. Adds a card to the end of
// the set. Unlike subjects and sets, it stays here afterwards with the
// form cleared, since cards are usually written several in a row. Once
// the set is full, the API refuses the next one and the form says why.
function NewCardPage() {
  const { subject, set } = useLoaderData<SetData>();
  const setPath = paths.set(subject.slug, set.slug);

  return (
    <FormPage
      title="New Card"
      back={{ to: setPath, label: `Back to ${set.title}` }}
      intro={
        <>
          Adding a card to{" "}
          <span className="font-semibold text-light-100">{set.title}</span>. A
          set holds at most {MAX_CARDS_PER_SET} cards.
        </>
      }
    >
      <CardForm
        defaultValues={{ question: "", answer: "" }}
        save={(values) => contentApi.createCard(subject.id, set.id, values)}
        renderSaved={(card) => (
          <FormStatus message={card ? "Card added." : null} />
        )}
        submitLabel="Add card"
        busyLabel="Adding…"
        cancelTo={setPath}
      />
    </FormPage>
  );
}

export default NewCardPage;
