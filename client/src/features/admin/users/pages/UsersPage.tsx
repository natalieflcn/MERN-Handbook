import { useCallback } from "react";
import { useLoaderData, useNavigation, useSearchParams } from "react-router";
import AdminPageHeader from "../../content/components/AdminPageHeader";
import { useNotice } from "../../content/useNotice";
import AdminsTable from "../components/AdminsTable";
import StudentsTable from "../components/StudentsTable";
import UsersToolbar from "../components/UsersToolbar";
import { toSearchParams, type UsersQuery } from "../listParams";
import type { UsersData } from "../loaders";
import { usersPaths } from "../paths";

// /admin/users: students or admins, ten to a page, searched by name and
// sorted by the toolbar. The choices live in the URL (see listParams.ts);
// changing one updates the URL, the loader fetches page 1 again, and the
// table starts over from it.
function UsersPage() {
  const data = useLoaderData<UsersData>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  // "Deleted Maya Chen.", sent by a student's profile after deleting them.
  const [notice] = useNotice();

  // Each change replaces the history entry instead of adding one, so Back
  // leaves the Users page rather than stepping through old searches and
  // sorts. Back from a profile still returns to the same list.
  const change = useCallback(
    (next: UsersQuery) =>
      setSearchParams(toSearchParams(next), { replace: true }),
    [setSearchParams],
  );

  // True while the loader fetches a new search, sort or list (the URL
  // changes but the page stays /admin/users).
  const searching =
    navigation.state === "loading" &&
    navigation.location.pathname === usersPaths.users;

  return (
    <div className="page-container flex flex-col gap-8 py-10">
      <AdminPageHeader title="Users" notice={notice}>
        <p className="text-[15px] text-muted-100">
          Every student and admin account. Open a profile to see their details.
        </p>
      </AdminPageHeader>

      <div className="flex flex-col gap-6">
        <UsersToolbar options={data.options} onChange={change} />
        {/* A new key for each search, sort or list, so the table drops
            the page it was on and starts from the loader's page 1. */}
        {"admins" in data ? (
          <AdminsTable
            key={searchParams.toString()}
            initial={data.admins}
            options={data.options}
            searching={searching}
          />
        ) : (
          <StudentsTable
            key={searchParams.toString()}
            initial={data.students}
            options={data.options}
            searching={searching}
          />
        )}
      </div>
    </div>
  );
}

export default UsersPage;
