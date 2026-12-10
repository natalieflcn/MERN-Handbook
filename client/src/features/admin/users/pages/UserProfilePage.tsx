import { useLoaderData } from "react-router";
import AdminPageHeader from "../../content/components/AdminPageHeader";
import type { UserData } from "../loaders";
import { usersPaths } from "../paths";
import AdminProfile from "../components/AdminProfile";
import StudentProfile from "../components/StudentProfile";

// /admin/users/:userId, for a student or an admin. Both have the name as
// the title and a link back to Users; the rest depends on the role. The
// email and join date are in each one's Profile panel.
function UserProfilePage() {
  const data = useLoaderData<UserData>();
  const { user } = data;

  return (
    <div className="page-container flex flex-col gap-8 py-10">
      <AdminPageHeader
        title={user.name}
        back={{ to: usersPaths.users, label: "Back to Users" }}
      />

      {/* Keyed by id, so moving from one profile to another starts the
          forms and the test table afresh. */}
      {"stats" in data ? (
        <StudentProfile
          key={data.user.id}
          student={data.user}
          stats={data.stats}
          tests={data.tests}
        />
      ) : (
        <AdminProfile admin={data.user} />
      )}
    </div>
  );
}

export default UserProfilePage;
