import { useId, type ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  // "danger" outlines the panel in red, for Delete Account.
  tone?: "default" | "danger";
}

// One panel on the Account Settings page: a heading, a line about what it
// does, then its form. The <section> is named by its heading, so screen
// reader users can jump between settings by region.
function SettingsSection({
  title,
  description,
  children,
  tone = "default",
}: SettingsSectionProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={`rounded-[20px] border bg-surface-100 p-6 sm:p-7 ${
        tone === "danger" ? "border-red-edge" : "border-line-200"
      }`}
    >
      <h2
        id={titleId}
        className={`font-display text-xl font-semibold ${
          tone === "danger" ? "text-red-0" : "text-light-0"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p className="mt-1.5 text-[15px] text-muted-100">{description}</p>
      )}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default SettingsSection;
