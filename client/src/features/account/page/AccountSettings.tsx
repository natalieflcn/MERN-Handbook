import { Link } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import { useAuth } from "../../auth/useAuth";
import { homePathFor } from "../../auth/homePath";
import ProfileSection from "../components/ProfileSection";
import PasswordSection from "../components/PasswordSection";
import CreateAdminSection from "../components/CreateAdminSection";
import DeleteAccountSection from "../components/DeleteAccountSection";

// /account (students) and /admin/account (admins). Each section is its own
// form with its own Save button and message, so changing one setting never
// sends the others. Admins also get Create Admin Account.
function AccountSettings() {
  const { user } = useAuth();
  // The route guards only let logged-in users here.
  if (!user) return null;

  return (
    // A narrower column inside page-container (whose own max-width can't be
    // overridden by a class beside it), lined up with other pages' headings.
    <div className="page-container py-10">
      <div className="flex max-w-[760px] flex-col gap-8">
        <header>
          {/* Students go to /dashboard, admins to /admin/dashboard. */}
          <Link
            to={homePathFor(user.role)}
            className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
          >
            <FiArrowLeft aria-hidden="true" />
            Back to Dashboard
          </Link>
          <h1 className="mt-2 font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
            Account Settings
          </h1>
        </header>

        <ProfileSection user={user} />
        <PasswordSection user={user} />
        {user.role === "admin" && <CreateAdminSection />}
        <DeleteAccountSection user={user} />
      </div>
    </div>
  );
}

export default AccountSettings;
