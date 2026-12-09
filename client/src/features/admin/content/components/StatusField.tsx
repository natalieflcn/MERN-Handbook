import type { UseFormRegisterReturn } from "react-hook-form";
import type { ContentStatus } from "../../../content/types";

const OPTIONS: { value: ContentStatus; label: string; description: string }[] =
  [
    {
      value: "draft",
      label: "Draft",
      description: "Only admins can see it.",
    },
    {
      value: "published",
      label: "Published",
      description: "Students and guests can study it.",
    },
    {
      value: "archived",
      label: "Archived",
      description: "Hidden again, but kept.",
    },
  ];

// The Status radio group on the Edit Subject and Edit Set forms. A
// fieldset with a legend, so each radio is read as "Status, Draft". Each
// option is a whole clickable card, outlined in green when chosen.
function StatusField({
  registration,
}: {
  registration: UseFormRegisterReturn;
}) {
  return (
    <fieldset>
      <legend className="text-[14px] font-medium text-light-100">Status</legend>
      <div className="mt-1.5 grid gap-3 sm:grid-cols-3">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer gap-3 rounded-[10px] border border-line-300 bg-surface-200 p-3.5 hover:border-muted-200 has-checked:border-green-100 has-checked:bg-green-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-0"
          >
            <input
              type="radio"
              value={option.value}
              {...registration}
              className="mt-1 accent-green-100"
            />
            <span>
              <span className="block text-[15px] font-semibold text-light-0">
                {option.label}
              </span>
              <span className="block text-[13px] text-muted-100">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default StatusField;
