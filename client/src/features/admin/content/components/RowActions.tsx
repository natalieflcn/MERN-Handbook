import { Link } from "react-router";
import {
  rowButtonPrimary,
  rowButtonSecondary,
} from "../../../dashboard/components/tableStyles";
import DeleteAction from "./DeleteAction";

interface RowActionsProps {
  kind: string;
  // Names the row for screen readers: "Edit JavaScript", "Delete card 3".
  name: string;
  // The item's own page: a subject's sets, a set's cards. Cards have none.
  browseTo?: string;
  editTo: string;
  // Navigation state for the edit page (the card's page number).
  editState?: unknown;
  deleteDetails: string;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
}

// A row's Browse (a link to its page, when it has one), Edit (a link to
// its edit page) and Delete (with confirmation), side by side at the end
// of the row.
function RowActions({
  kind,
  name,
  browseTo,
  editTo,
  editState,
  deleteDetails,
  onDelete,
  onDeleted,
}: RowActionsProps) {
  return (
    <div className="flex justify-end gap-3">
      {browseTo && (
        <Link to={browseTo} className={rowButtonSecondary}>
          Browse <span className="sr-only">{name}</span>
        </Link>
      )}
      <Link to={editTo} state={editState} className={rowButtonPrimary}>
        {/* The space stays outside the sr-only span: inside it, it's
            dropped and the name reads "EditJavaScript". */}
        Edit <span className="sr-only">{name}</span>
      </Link>
      <DeleteAction
        kind={kind}
        name={name}
        details={deleteDetails}
        trigger="row"
        onDelete={onDelete}
        onDeleted={onDeleted}
      />
    </div>
  );
}

export default RowActions;
