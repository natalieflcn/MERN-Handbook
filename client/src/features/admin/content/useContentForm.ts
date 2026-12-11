import { useEffect, useState, type FormEvent } from "react";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { ApiError } from "../../../services/apiClient";

// A React Hook Form form that saves through the content API. It adds what
// every content form needs on top of useForm:
//
// - Loading: `submitting` while the request runs. A second submit in the
//   meantime is ignored.
// - Errors: rule errors appear on submit and stay until the next submit
//   (reValidateMode "onSubmit"), like the auth forms. An ApiError with a
//   `field` goes under that field and focuses it; anything else goes to
//   `formError`.
// - Success, one of two ways:
//   - With `onSaved` (most forms): it's called with what the API returned,
//     usually to navigate to the saved item's page. If it returns a promise
//     (as navigating does), `submitting` lasts until that page has loaded,
//     so the form can't be sent twice.
//   - Without it (New Card): the fields are cleared for the next one, and
//     `saved` holds what the API returned until the next submit.
export function useContentForm<Values extends FieldValues, Saved>(
  defaultValues: DefaultValues<Values>,
  save: (values: Values) => Promise<Saved>,
  onSaved?: (saved: Saved) => void | Promise<void>,
) {
  const { register, handleSubmit, setError, reset, formState } =
    useForm<Values>({ defaultValues, reValidateMode: "onSubmit" });
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const [saved, setSaved] = useState<Saved | null>(null);
  const clearOnSuccess = !onSaved;

  // React Hook Form's advice is to reset after a successful submit has
  // finished, not inside it. keepIsSubmitSuccessful keeps the success
  // message showing once the fields are empty again. It runs on `saved`,
  // a new object after every successful save: isSubmitSuccessful alone
  // stays true after the first one (keepIsSubmitSuccessful), so the
  // fields would only clear once.
  useEffect(() => {
    if (clearOnSuccess && isSubmitSuccessful && saved) {
      reset(undefined, { keepIsSubmitSuccessful: true });
    }
  }, [clearOnSuccess, isSubmitSuccessful, saved, reset]);

  const submit = handleSubmit(async (values) => {
    let result: Saved;
    try {
      result = await save(values);
    } catch (error) {
      // setError makes the submit unsuccessful, so `saved` hides below.
      if (error instanceof ApiError && error.field) {
        setError(
          error.field as Path<Values>,
          { message: error.message },
          { shouldFocus: true },
        );
      } else {
        setError("root.server", {
          message:
            error instanceof ApiError
              ? error.message
              : "Something went wrong. Please try again.",
        });
      }
      return;
    }
    setSaved(result);
    await onSaved?.(result);
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (isSubmitting) {
      event.preventDefault();
      return;
    }
    void submit(event);
  }

  return {
    register,
    errors,
    formError: errors.root?.server?.message ?? null,
    submitting: isSubmitting,
    saved: isSubmitSuccessful ? saved : null,
    onSubmit,
  };
}
