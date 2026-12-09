import { useId, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "../../../../components/ui/buttonStyles";
import { busy } from "../../../auth/components/authStyles";
import { FormAlert } from "../../../auth/components/FormMessages";
import { rowButtonDanger } from "../../../dashboard/components/tableStyles";
import { ContentError } from "../../../content/contentApi";

interface DeleteActionProps {
  // "subject", "set" or "card": for the buttons ("Delete subject").
  kind: string;
  // What's being deleted, for the dialog's title and the row button's
  // screen reader name: "JavaScript", "this card".
  name: string;
  // What goes with it: "JavaScript and its 3 sets and 14 cards will be
  // deleted."
  details: ReactNode;
  // "row": a compact Delete in a table row. "page": a full-size
  // "Delete this subject" at the bottom of the item's own page.
  trigger: "row" | "page";
  // The request. If it throws, the dialog stays open with the error.
  onDelete: () => Promise<void>;
  // After the request succeeded and the dialog closed: reload the list,
  // or leave the page.
  onDeleted: () => void;
}

// A Delete button that only opens a confirmation <dialog>, like Delete
// Account (showModal: focus moves in and stays, Esc closes it, focus
// returns to the button). Deleting is permanent and takes everything
// under the item with it, so the dialog says so before anything happens.
function DeleteAction({
  kind,
  name,
  details,
  trigger,
  onDelete,
  onDeleted,
}: DeleteActionProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    dialogRef.current?.showModal();
  }

  async function confirm() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete();
    } catch (err) {
      setError(
        err instanceof ContentError
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setDeleting(false);
      return;
    }
    setDeleting(false);
    dialogRef.current?.close();
    onDeleted();
  }

  return (
    <>
      {trigger === "row" ? (
        <button type="button" onClick={open} className={rowButtonDanger}>
          Delete<span className="sr-only"> {name}</span>
        </button>
      ) : (
        <button type="button" onClick={open} className={buttonClass("danger")}>
          Delete this {kind}
        </button>
      )}

      {/* The content sits in an inner box with the padding, so a click
          whose target is the <dialog> itself can only be on the backdrop.
          The backdrop doesn't close it mid-delete. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(e) => {
          if (e.target === e.currentTarget && !deleting) {
            e.currentTarget.close();
          }
        }}
        onCancel={(e) => {
          if (deleting) e.preventDefault();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[20px] border border-red-edge bg-surface-100 text-left text-light-200 backdrop:bg-dark-200/75"
      >
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <div>
            <h2
              id={titleId}
              className="font-display text-xl font-semibold text-light-0"
            >
              Are you sure you want to delete {name}?
            </h2>
            <div id={descriptionId} className="mt-3 flex flex-col gap-3">
              <p className="text-[15px]">{details}</p>
              <p className="flex items-start gap-2.5 rounded-[10px] text-[14px] text-red-0">
                This is permanent. Deleted content can't be recovered.
              </p>
            </div>
          </div>
          <FormAlert message={error} />
          <div className="flex flex-wrap justify-end gap-4">
            <button
              type="button"
              onClick={() => {
                if (!deleting) dialogRef.current?.close();
              }}
              className={buttonClass("secondary")}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              aria-disabled={deleting || undefined}
              className={buttonClass("danger", busy)}
            >
              {deleting ? "Deleting…" : `Delete ${kind}`}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export default DeleteAction;
