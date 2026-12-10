// Validation for the content forms, as React Hook Form rules (passed to
// register()). Typed as just { validate } rather than RegisterOptions, so
// the same rules fit any form's field names. Every message is a sentence,
// shown under its field.

export const MAX_NAME_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 200;
export const MAX_QUESTION_LENGTH = 300;
export const MAX_ANSWER_LENGTH = 1000;

// Required and at most `max` characters, ignoring spaces at either end
// (the API trims them). `label` is lowercase: "name", "answer".
function requiredText(
  label: string,
  max: number,
): { validate: (value: string) => string | true } {
  const article = /^[aeiou]/.test(label) ? "an" : "a";
  return {
    validate: (value: string) => {
      const text = value.trim();
      if (!text) return `Enter ${article} ${label}.`;
      if (text.length > max) {
        return `Keep the ${label} to ${max} characters or fewer.`;
      }
      return true;
    },
  };
}

// Both forms call it a name (user's wording), so subjects and sets share
// these rules. Sets still store it as `title` until the field is renamed.
export const nameRules = requiredText("name", MAX_NAME_LENGTH);
export const descriptionRules = requiredText(
  "description",
  MAX_DESCRIPTION_LENGTH,
);
export const questionRules = requiredText("question", MAX_QUESTION_LENGTH);
export const answerRules = requiredText("answer", MAX_ANSWER_LENGTH);
