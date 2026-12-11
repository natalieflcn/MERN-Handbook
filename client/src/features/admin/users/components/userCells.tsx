import { Link } from "react-router";
import {
  cell,
  rowButtonSecondary,
  textLink,
} from "../../../dashboard/components/tableStyles";
import type { UserSummary } from "../../../auth/mockUsersApi";
import { joinedFormat } from "../joinedFormat";
import { usersPaths } from "../paths";

// The cells the students and admins tables share.

// The row's header: the name, linking to the profile.
export function NameCell({ user }: { user: UserSummary }) {
  return (
    <th scope="row" className={`${cell} text-left font-semibold`}>
      <Link to={usersPaths.user(user.id)} className={textLink}>
        {user.name}
      </Link>
    </th>
  );
}

export function EmailCell({ user }: { user: UserSummary }) {
  return <td className={`${cell} text-muted-100`}>{user.email}</td>;
}

export function JoinedCell({ user }: { user: UserSummary }) {
  return (
    <td className={`${cell} tabular-nums`}>
      <time dateTime={new Date(user.joinedAt).toISOString()}>
        {joinedFormat.format(user.joinedAt)}
      </time>
    </td>
  );
}

// "View profile", read as "View profile of Maya Chen".
export function ViewProfileCell({ user }: { user: UserSummary }) {
  return (
    <td className={`${cell} text-right`}>
      <Link to={usersPaths.user(user.id)} className={rowButtonSecondary}>
        View profile <span className="sr-only">of {user.name}</span>
      </Link>
    </td>
  );
}
