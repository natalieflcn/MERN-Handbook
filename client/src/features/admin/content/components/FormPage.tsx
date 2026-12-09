import type { ReactNode } from "react";
import AdminPageHeader from "./AdminPageHeader";

interface FormPageProps {
  title: string;
  back: { to: string; label: string };
  // A line under the title about what the form does.
  intro: ReactNode;
  // The form.
  children: ReactNode;
}

// The layout of every create and edit page: the header, then the form, in
// a column narrower than the lists (like Account Settings).
function FormPage({ title, back, intro, children }: FormPageProps) {
  return (
    <div className="page-container py-10">
      <div className="flex max-w-[760px] flex-col gap-8">
        <AdminPageHeader title={title} back={back}>
          <p className="text-[15px] text-muted-100">{intro}</p>
        </AdminPageHeader>
        {children}
      </div>
    </div>
  );
}

export default FormPage;
