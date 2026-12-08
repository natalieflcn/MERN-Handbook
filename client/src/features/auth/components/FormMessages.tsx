import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";

// A problem with the whole form, such as "Incorrect email or password."
// role="alert" makes screen readers announce it as soon as it appears.
export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="flex items-start gap-2.5 rounded-[10px] border border-red-edge bg-red-tint px-3.5 py-2.5 text-[14px] text-red-0"
    >
      <FiAlertCircle aria-hidden="true" className="mt-0.5 flex-none" />
      {message}
    </p>
  );
}

// A quiet "Saved" after a successful submit. The live region is always in
// the page and only its text changes, which is what makes screen readers
// announce it (a region added together with its text is often missed).
export function FormStatus({ message }: { message: string | null }) {
  return (
    <p
      role="status"
      className="flex items-center gap-2 text-[14px] text-green-0 empty:hidden"
    >
      {message && (
        <>
          <FiCheckCircle aria-hidden="true" className="flex-none" />
          {message}
        </>
      )}
    </p>
  );
}
