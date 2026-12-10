import { useLoaderData, useRevalidator } from "react-router";
import { useAuth } from "../../../auth/useAuth";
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
// the set is full, the form is disabled and its heading says why.
function NewCardPage() {
  const { subject, set } = useLoaderData<SetData>();
  const setPath = paths.set(subject.slug, set.slug);
  // Re-runs the loader after each card is added, so the count below
  // stays current while the page stays open.
  const revalidator = useRevalidator();
  const { user } = useAuth();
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
          // Light green when full, so it stands apart from the muted count.
          <p
            className={`-mb-2 font-display text-[13px] font-semibold tabular-nums ${full ? "text-green-0" : "text-muted-100"}`}
          >
            {full ? (
              `Set Full (${set.cardCount}/${MAX_CARDS_PER_SET})`
            ) : (
              // Seen as "Card 4/30", read as "Card 4 of 30". The whole
              // spoken text is in one span, because spaces at the edge of
              // a hidden span get dropped ("Card 4of 30").
              <>
                <span aria-hidden="true">
                  Card {set.cardCount + 1}/{MAX_CARDS_PER_SET}
                </span>
                <span className="sr-only">
                  Card {set.cardCount + 1} of {MAX_CARDS_PER_SET}
                </span>
              </>
            )}
          </p>
        }
        disabled={full}
        defaultValues={{ question: "", answer: "" }}
        save={async (values) => {
          // Counted toward the admin's "Cards created" (Users, profile).
          const card = await contentApi.createCard(
            subject.id,
            set.id,
            values,
            user?.id,
          );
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
