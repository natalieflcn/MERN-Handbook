import type { AdminSummary } from "../../../auth/mockUsersApi";
import SettingsSection from "../../../account/components/SettingsSection";
import { joinedFormat } from "../joinedFormat";
import ProfileStats from "./ProfileStats";

// The body of an admin's profile (UserProfilePage gives the title): how
// much content they've added, then their name, email and join date,
// read-only. No admin can edit, reset or delete another admin here; each
// manages their own account in Account Settings.
function AdminProfile({ admin }: { admin: AdminSummary }) {
  return (
    <>
      <ProfileStats
        stats={[
          { label: "Subjects Created", value: admin.subjectsCreated },
          { label: "Sets Created", value: admin.setsCreated },
          { label: "Cards Created", value: admin.cardsCreated },
        ]}
      />

      <SettingsSection
        title="Profile"
        description="Admins change their own name and email in Account Settings."
      >
        {/* One row on wide screens, the join date at the far right; each
            pair wraps onto its own line when there's no room. */}
        <dl className="flex flex-wrap gap-x-48 gap-y-3 text-[15px]">
          <div className="flex gap-6">
            <dt className="text-muted-100">Name</dt>
            <dd className="text-light-0">{admin.name}</dd>
          </div>
          <div className="flex min-w-0 gap-6">
            <dt className="text-muted-100">Email</dt>
            <dd className="break-words text-light-0">{admin.email}</dd>
          </div>
          <div className="flex gap-1.5 sm:ml-auto">
            <dt className="text-muted-100">Joined</dt>
            <dd className="text-muted-100">
              <time dateTime={new Date(admin.joinedAt).toISOString()}>
                {joinedFormat.format(admin.joinedAt)}
              </time>
            </dd>
          </div>
        </dl>
      </SettingsSection>
    </>
  );
}

export default AdminProfile;
