import { cell } from "../../../dashboard/components/tableStyles";
import * as authApi from "../../../auth/authApi";
import type { AdminSummary } from "../../../auth/authApi";
import type { Page } from "../../../content/types";
import ContentTable from "../../content/components/ContentTable";
import ListPanel from "../../content/components/ListPanel";
import { usePagedList } from "../../content/usePagedList";
import type { UsersQuery } from "../listParams";
import { EmailCell, JoinedCell, NameCell, ViewProfileCell } from "./userCells";

interface AdminsTableProps {
  // Page 1, from the loader.
  initial: Page<AdminSummary>;
  options: Extract<UsersQuery, { role: "admins" }>;
  // While a new search or sort loads (see StudentsTable).
  searching: boolean;
}

// The Admins list, like StudentsTable but with the cards each admin has
// created instead of an average score.
function AdminsTable({ initial, options, searching }: AdminsTableProps) {
  const list = usePagedList(initial, (page) =>
    authApi.listAdmins({ ...options, page }),
  );

  return (
    <ListPanel
      title="All Admins"
      noun="admin"
      list={{
        ...list,
        itemCount: list.items.length,
        loading: list.loading || searching,
      }}
      empty={
        options.query.trim()
          ? `There are no admins named “${options.query.trim()}”.`
          : "There are no admins yet."
      }
    >
      <ContentTable columns={["Name", "Email", "Cards Created", "Joined"]}>
        {list.items.map((admin) => (
          <tr key={admin.id}>
            <NameCell user={admin} />
            <EmailCell user={admin} />
            <td className={`${cell} tabular-nums`}>{admin.cardsCreated}</td>
            <JoinedCell user={admin} />
            <ViewProfileCell user={admin} />
          </tr>
        ))}
      </ContentTable>
    </ListPanel>
  );
}

export default AdminsTable;
