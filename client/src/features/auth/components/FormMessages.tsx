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
//
// With fadeKey, the message fades out over 3 seconds, like Test Mode's
// expiry notice; a new key starts the fade over. Only the inner span is
// replaced, never the live region. The caller clears the message once the
// fade ends (see useNotice).
export function FormStatus({
  message,
  fadeKey,
}: {
  message: string | null;
  fadeKey?: string | number;
}) {
  return (
    <p role="status" className="text-[14px] text-green-0 empty:hidden">
      {message && (
        <span
          key={fadeKey}
          className={`flex items-center gap-2 ${fadeKey === undefined ? "" : "animate-fade-out-late"}`}
        >
          <FiCheckCircle aria-hidden="true" className="flex-none" />
          {message}
        </span>
      )}
    </p>
  );
}
