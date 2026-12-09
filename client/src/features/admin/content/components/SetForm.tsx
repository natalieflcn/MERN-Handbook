import type { SetSummary, SetUpdate } from "../../../content/types";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  descriptionRules,
  titleRules,
} from "../rules";
import { useContentForm } from "../useContentForm";
import ContentField from "./ContentField";
import FormShell from "./FormShell";
import StatusField from "./StatusField";

interface SetFormProps {
  defaultValues: SetUpdate;
  // Edit shows the Status field; New leaves it out (new sets are drafts).
  withStatus: boolean;
  save: (values: SetUpdate) => Promise<SetSummary>;
  onSaved: (set: SetSummary) => void;
  submitLabel: string;
  busyLabel: string;
  cancelTo: string;
}

// The New Set and Edit Set form: title, description, and on Edit the
// status.
function SetForm({
  defaultValues,
  withStatus,
  save,
  onSaved,
  submitLabel,
  busyLabel,
  cancelTo,
}: SetFormProps) {
  const form = useContentForm(defaultValues, save, onSaved);

  return (
    <FormShell
      onSubmit={form.onSubmit}
      formError={form.formError}
      submitting={form.submitting}
      submitLabel={submitLabel}
      busyLabel={busyLabel}
      cancelTo={cancelTo}
    >
      <ContentField
        label="Title"
        hint={`For example, “Closures”. Up to ${MAX_NAME_LENGTH} characters.`}
        registration={form.register("title", titleRules)}
        error={form.errors.title?.message}
      />
      <ContentField
        label="Description"
        hint={`One line on what the set covers. Up to ${MAX_DESCRIPTION_LENGTH} characters.`}
        multiline
        registration={form.register("description", descriptionRules)}
        error={form.errors.description?.message}
      />
      {withStatus && <StatusField registration={form.register("status")} />}
    </FormShell>
  );
}

export default SetForm;
