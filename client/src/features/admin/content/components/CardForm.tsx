import type { ReactNode } from "react";
import type { CardInput, Flashcard } from "../../../content/types";
import {
  MAX_ANSWER_LENGTH,
  MAX_QUESTION_LENGTH,
  answerRules,
  questionRules,
} from "../rules";
import { useContentForm } from "../useContentForm";
import ContentField from "./ContentField";
import FormShell from "./FormShell";

interface CardFormProps {
  defaultValues: CardInput;
  save: (values: CardInput) => Promise<Flashcard>;
  // Edit Card leaves the page once saved. New Card leaves this out: the
  // form clears for the next card and `renderSaved` says it was added.
  onSaved?: (card: Flashcard) => void | Promise<void>;
  renderSaved?: (card: Flashcard | null) => ReactNode;
  // Above the fields: New Card's "Card 5/30".
  heading?: ReactNode;
  // New Card on a full set: nothing can be typed or added.
  disabled?: boolean;
  submitLabel: string;
  busyLabel: string;
  cancelTo: string;
}

// The New Card and Edit Card form: a question and its answer.
function CardForm({
  defaultValues,
  save,
  onSaved,
  renderSaved,
  heading,
  disabled,
  submitLabel,
  busyLabel,
  cancelTo,
}: CardFormProps) {
  const form = useContentForm(defaultValues, save, onSaved);

  return (
    <FormShell
      onSubmit={form.onSubmit}
      formError={form.formError}
      submitting={form.submitting}
      submitLabel={submitLabel}
      busyLabel={busyLabel}
      cancelTo={cancelTo}
      status={renderSaved?.(form.saved)}
      disabled={disabled}
    >
      {heading}
      <ContentField
        label="Question"
        hint={`Up to ${MAX_QUESTION_LENGTH} characters.`}
        multiline
        registration={form.register("question", questionRules)}
        error={form.errors.question?.message}
      />
      <ContentField
        label="Answer"
        hint={`Up to ${MAX_ANSWER_LENGTH} characters.`}
        multiline
        registration={form.register("answer", answerRules)}
        error={form.errors.answer?.message}
      />
    </FormShell>
  );
}

export default CardForm;
