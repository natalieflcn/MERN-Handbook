import { useEffect, useRef } from "react";
import {
  useLoaderData,
  useLocation,
  useNavigate,
  useRevalidator,
} from "react-router";
import { FiPlus } from "react-icons/fi";
import ButtonLink from "../../../../components/ui/ButtonLink";
import { buttonClass } from "../../../../components/ui/buttonStyles";
import * as contentApi from "../../../content/contentApi";
import {
  MAX_CARDS_PER_SET,
  type Flashcard,
  type Page,
} from "../../../content/types";
import type { SetData } from "../loaders";
import { cardDeleteDetails, setDeleteDetails } from "../deleteDetails";
import { paths } from "../paths";
import { usePagedList } from "../usePagedList";
import { useNotice, type ContentNavState } from "../useNotice";
import AdminPageHeader from "../components/AdminPageHeader";
import DeleteAction from "../components/DeleteAction";
import ListPanel from "../components/ListPanel";
import RowActions from "../components/RowActions";
import StatusBadge from "../components/StatusBadge";

// /admin/content/:subjectSlug/:setSlug: one set and its cards, ten to a page.
// "Add Card" and "Edit Set" sit by the title; each card has Edit and
// Delete; a "Delete this set" button sits at the bottom right.
function SetPage() {
  const { subject, set, cards } = useLoaderData<SetData>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [notice, setNotice] = useNotice();
  // Back from editing a card: open on the page that card was on.
  const startPage = (useLocation().state as ContentNavState | null)?.page;
  const full = set.cardCount >= MAX_CARDS_PER_SET;

  return (
    <div className="page-container flex flex-col gap-8 py-10">
      <AdminPageHeader
        title={set.title}
        back={{
          to: paths.subject(subject.slug),
          label: `Back to ${subject.name}`,
        }}
        notice={notice}
        action={
          <>
            {full ? (
              // A full set can't take more cards. A button, not a link, so
              // it can be aria-disabled and still say why when focused.
              <button
                type="button"
                aria-disabled="true"
                title={`This set is full: a set holds at most ${MAX_CARDS_PER_SET} cards.`}
                className={buttonClass(
                  "primary",
                  "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
                )}
              >
                <FiPlus aria-hidden="true" />
                Add Card
                <span className="sr-only">
                  {" "}
                  (this set is full: a set holds at most {
                    MAX_CARDS_PER_SET
                  }{" "}
                  cards)
                </span>
              </button>
            ) : (
              <ButtonLink to={paths.newCard(subject.slug, set.slug)}>
                <FiPlus aria-hidden="true" />
                Add Card
              </ButtonLink>
            )}
            <ButtonLink
              to={paths.editSet(subject.slug, set.slug)}
              variant="neutral"
            >
              Edit Set
            </ButtonLink>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={set.status} />
          <p className="text-[15px] text-muted-100">{set.description}</p>
        </div>
      </AdminPageHeader>

      {/* Keyed by set, so moving to another set starts from its page 1. */}
      <CardsList
        key={set.id}
        subjectId={subject.id}
        setId={set.id}
        editCardPath={(cardId) =>
          paths.editCard(subject.slug, set.slug, cardId)
        }
        initial={cards}
        startPage={startPage}
        onCardDeleted={(n) => {
          setNotice(`Deleted card ${n}.`);
          // Runs the loader again, so the card count (and whether Add
          // Card is allowed) is up to date.
          void revalidator.revalidate();
        }}
      />

      {/* Delete this set, at the bottom right. */}
      <div className="flex justify-end">
        <DeleteAction
          kind="set"
          name={set.title}
          details={setDeleteDetails(set)}
          trigger="page"
          onDelete={() => contentApi.deleteSet(subject.id, set.id)}
          onDeleted={() =>
            navigate(paths.subject(subject.slug), {
              state: { notice: `Deleted ${set.title}.` },
            })
          }
        />
      </div>
    </div>
  );
}

function CardsList({
  subjectId,
  setId,
  editCardPath,
  initial,
  startPage,
  onCardDeleted,
}: {
  subjectId: string;
  setId: string;
  editCardPath: (cardId: string) => string;
  initial: Page<Flashcard>;
  startPage?: number;
  // Called with the deleted card's number ("card 12").
  onCardDeleted: (n: number) => void;
}) {
  const list = usePagedList(initial, (page) =>
    contentApi.listCards(subjectId, setId, page),
  );
  const { goTo } = list;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Once, on arrival: the loader only sends page 1.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (startPage && startPage > 1) void goTo(startPage);
  }, [goTo, startPage]);

  const offset = (list.page - 1) * list.pageSize;

  return (
    <ListPanel
      title="Cards"
      noun="card"
      count={`${list.total} of ${MAX_CARDS_PER_SET}`}
      list={{ ...list, itemCount: list.items.length }}
      empty="This set has no cards yet. Add one to get started."
      headingRef={headingRef}
    >
      <ol className="divide-y divide-line-200">
        {list.items.map((card, i) => {
          const n = offset + i + 1;
          return (
            <li key={card.id} className="flex items-start gap-4 px-5 py-4">
              <span className="w-6 flex-none pt-0.5 font-mono text-[13px] text-muted-200 tabular-nums">
                {n}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-light-0">{card.question}</p>
                <p className="mt-1 text-[14px] text-muted-100">{card.answer}</p>
              </div>
              <div className="flex-none">
                <RowActions
                  kind="card"
                  name={`card ${n}`}
                  editTo={editCardPath(card.id)}
                  editState={{ page: list.page } satisfies ContentNavState}
                  deleteDetails={cardDeleteDetails(card.question)}
                  onDelete={() =>
                    contentApi.deleteCard(subjectId, setId, card.id)
                  }
                  onDeleted={async () => {
                    await list.reload();
                    onCardDeleted(n);
                    headingRef.current?.focus();
                  }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </ListPanel>
  );
}

export default SetPage;
