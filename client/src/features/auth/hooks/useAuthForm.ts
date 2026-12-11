import { useState, type FormEvent } from "react";
import { ApiError } from "../../../services/apiClient";

// Messages per field; null or missing means the field is fine.
type FieldErrors<F extends string> = Partial<Record<F, string | null>>;

interface Options<F extends string> {
  // Every field's starting value. Its key order is the order the fields
  // appear in, so the first invalid one gets focus.
  initial: Record<F, string>;
  validate: (values: Record<F, string>) => FieldErrors<F>;
  // Sends the request. Throw an ApiError to show its message.
  onSubmit: (values: Record<F, string>) => Promise<void>;
  // Fields to empty after a successful submit, e.g. passwords.
  clearOnSuccess?: F[];
}

// The state every auth and account form shares: field values, errors, the
// request in flight, and whether it succeeded.
//
// Errors appear on submit, not while typing, and stay until the next
// submit. When a submit finds a problem, focus moves to the first field
// with an error, so keyboard and screen reader users land on it.
export function useAuthForm<F extends string>({
  initial,
  validate,
  onSubmit,
  clearOnSuccess = [],
}: Options<F>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<F>>({});
  // An error about the whole form, e.g. "Incorrect email or password."
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const fields = Object.keys(initial) as F[];

  function focusField(form: HTMLFormElement, name: F) {
    const input = form.elements.namedItem(name);
    if (input instanceof HTMLElement) input.focus();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget;

    const found = validate(values);
    setErrors(found);
    setFormError(null);
    setSucceeded(false);

    const firstInvalid = fields.find((f) => found[f]);
    if (firstInvalid) {
      focusField(form, firstInvalid);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
      setSucceeded(true);
      if (clearOnSuccess.length > 0) {
        setValues((v) => {
          const next = { ...v };
          for (const f of clearOnSuccess) next[f] = "";
          return next;
        });
      }
    } catch (err) {
      const field = err instanceof ApiError ? err.field : undefined;
      if (field && (fields as string[]).includes(field)) {
        setErrors({ [field]: (err as ApiError).message } as FieldErrors<F>);
        focusField(form, field as F);
      } else if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Props for one FormField: <FormField label="Email" {...field("email")} />
  function field(name: F) {
    return {
      name,
      value: values[name],
      error: errors[name] ?? undefined,
      onChange: (value: string) => {
        setValues((v) => ({ ...v, [name]: value }));
        setSucceeded(false);
      },
    };
  }

  // Back to the starting values with no messages, e.g. when a dialog
  // holding the form is closed without submitting.
  function reset() {
    setValues(initial);
    setErrors({});
    setFormError(null);
    setSucceeded(false);
  }

  return {
    values,
    field,
    formError,
    submitting,
    succeeded,
    handleSubmit,
    reset,
  };
}
