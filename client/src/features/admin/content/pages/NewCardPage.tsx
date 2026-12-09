import { useLoaderData, useRevalidator } from "react-router";
import * as contentApi from "../../../content/contentApi";
import { MAX_CARDS_PER_SET } from "../../../content/types";
import type { SetData } from "../loaders";
import { paths } from "../paths";
import FormPage from "../components/FormPage";
import CardForm from "../components/CardForm";
import FadingStatus from "../components/FadingStatus";

// /admin/content/:subjectSlug/:setSlug/cards/new. Adds a card to the end of
// the set. Unlike subjects and sets, it stays here afterwards with the
// form cleared, since cards are usually written several in a row. Once
// the set is full, the API refuses the next one and the form says why.
function NewCardPage() {
  const { subject, set } = useLoaderData<SetData>();
  const setPath = paths.set(subject.slug, set.slug);
  // Re-runs the loader after each card is added, so the count below
  // stays current while the page stays open.
  const revalidator = useRevalidator();
  const full = set.cardCount >= MAX_CARDS_PER_SET;

  return (
    <FormPage
      title="New Card"
      back={{ to: setPath, label: `Back to ${set.title}` }}
      intro={
        <>
          Adding a card to{" "}
          <span className="font-semibold text-light-100">{set.title}</span>.
        </>
      }
    >
      <CardForm
        // The number the card being written will get: "Card 5/30" when the
        // set has 4. A full set can't take a 31st, so it says so instead.
        heading={
          <p className="-mb-2 font-display text-[13px] font-semibold text-muted-100 tabular-nums">
            {full ? (
              `Set full (${set.cardCount}/${MAX_CARDS_PER_SET})`
            ) : (
              <>
                Card {set.cardCount + 1}
                <span aria-hidden="true">/</span>
                <span className="sr-only"> of </span>
                {MAX_CARDS_PER_SET}
              </>
            )}
          </p>
        }
        defaultValues={{ question: "", answer: "" }}
        save={async (values) => {
          const card = await contentApi.createCard(subject.id, set.id, values);
          void revalidator.revalidate();
          return card;
        }}
        renderSaved={(card) => (
          // Fades out after 3 seconds; the next card added shows it again.
          <FadingStatus
            message={card ? "Card added." : null}
            fadeKey={card?.id ?? ""}
          />
        )}
        submitLabel="Add card"
        busyLabel="Adding…"
        cancelTo={setPath}
      />
    </FormPage>
  );
}

export default NewCardPage;
