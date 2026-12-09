import { Link } from "react-router";
import { rowButtonPrimary } from "../../../dashboard/components/tableStyles";
import DeleteAction from "./DeleteAction";

interface RowActionsProps {
  kind: string;
  // Names the row for screen readers: "Edit JavaScript", "Delete card 3".
  name: string;
  editTo: string;
  // Navigation state for the edit page (the card's page number).
  editState?: unknown;
  deleteDetails: string;
  onDelete: () => Promise<void>;
  onDeleted: () => void;
}

// A row's Edit (a link to its edit page) and Delete (with confirmation),
// side by side at the end of the row, as in the admin mockups.
function RowActions({
  kind,
  name,
  editTo,
  editState,
  deleteDetails,
  onDelete,
  onDeleted,
}: RowActionsProps) {
  return (
    <div className="flex justify-end gap-3">
      <Link to={editTo} state={editState} className={rowButtonPrimary}>
        Edit<span className="sr-only"> {name}</span>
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
