import type { ReactNode } from "react";
import { Link } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import { FormStatus } from "../../../auth/components/FormMessages";
import type { Notice } from "../useNotice";

interface AdminPageHeaderProps {
  title: string;
  // A link back up the content tree. The Subjects page has none.
  back?: { to: string; label: string };
  // Under the title: a status badge, a description.
  children?: ReactNode;
  // On the right of the title: "New subject", or "Add set" and "Edit
  // Subject".
  action?: ReactNode;
  // A confirmation from the last action: "Subject created.", "Deleted
  // Closures." It fades out on its own (see useNotice).
  notice?: Notice | null;
}

// The top of every admin content page, laid out like Account Settings:
// a back link, the h1, then whatever describes the page, then the notice
// (in a role="status" region that is always there, so it's announced).
function AdminPageHeader({
  title,
  back,
  children,
  action,
  notice = null,
}: AdminPageHeaderProps) {
  return (
    <header>
      {back && (
        <Link
          to={back.to}
          className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
        >
          <FiArrowLeft aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
          {title}
        </h1>
        {action && <div className="flex flex-wrap gap-3">{action}</div>}
      </div>
      {children && <div className="mt-3">{children}</div>}
      {/* Hidden (and takes no space) while there's no notice. */}
      <div className="mt-3 has-[p:empty]:hidden">
        <FormStatus message={notice?.message ?? null} fadeKey={notice?.id} />
      </div>
    </header>
  );
}

export default AdminPageHeader;
