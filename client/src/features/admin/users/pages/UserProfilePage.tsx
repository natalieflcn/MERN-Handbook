import { useLoaderData } from "react-router";
import AdminPageHeader from "../../content/components/AdminPageHeader";
import { joinedFormat } from "../joinedFormat";
import type { UserData } from "../loaders";
import { usersPaths } from "../paths";

// /admin/users/:userId, for a student or an admin. A placeholder: the
// name, role, email and join date, until the profile details are decided.
function UserProfilePage() {
  const { user } = useLoaderData<UserData>();

  return (
    <div className="page-container flex flex-col gap-8 py-10">
      <AdminPageHeader
        title={user.name}
        back={{ to: usersPaths.users, label: "Back to Users" }}
      >
        <p className="text-[15px] text-muted-100">
          {user.role === "admin" ? "Admin" : "Student"} · {user.email} · Joined{" "}
          <time dateTime={new Date(user.joinedAt).toISOString()}>
            {joinedFormat.format(user.joinedAt)}
          </time>
        </p>
      </AdminPageHeader>
    </div>
  );
}

export default UserProfilePage;
