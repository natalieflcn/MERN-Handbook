import { describe, expect, it } from "vitest";
import {
  MAX_ANSWER_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_QUESTION_LENGTH,
  answerRules,
  descriptionRules,
  nameRules,
  questionRules,
  titleRules,
} from "./rules";

describe("content form rules", () => {
  it("uses 60 characters for names and titles and 200 for descriptions", () => {
    expect(MAX_NAME_LENGTH).toBe(60);
    expect(MAX_DESCRIPTION_LENGTH).toBe(200);
  });

  it("asks for a value when the field is empty or only spaces", () => {
    expect(nameRules.validate("")).toBe("Enter a name.");
    expect(nameRules.validate("   ")).toBe("Enter a name.");
    expect(titleRules.validate("")).toBe("Enter a title.");
    expect(titleRules.validate(" \n\t ")).toBe("Enter a title.");
    expect(descriptionRules.validate("")).toBe("Enter a description.");
    expect(descriptionRules.validate("  ")).toBe("Enter a description.");
  });

  it("accepts a name or title of exactly 60 characters and refuses 61", () => {
    expect(nameRules.validate("a".repeat(60))).toBe(true);
    expect(nameRules.validate("a".repeat(61))).toBe(
      "Keep the name to 60 characters or fewer.",
    );
    expect(titleRules.validate("a".repeat(60))).toBe(true);
    expect(titleRules.validate("a".repeat(61))).toBe(
      "Keep the title to 60 characters or fewer.",
    );
  });

  it("accepts a description of exactly 200 characters and refuses 201", () => {
    expect(descriptionRules.validate("a".repeat(200))).toBe(true);
    expect(descriptionRules.validate("a".repeat(201))).toBe(
      "Keep the description to 200 characters or fewer.",
    );
  });

  it("doesn't count spaces at either end toward the limit", () => {
    expect(nameRules.validate(`  ${"a".repeat(60)}  `)).toBe(true);
    expect(descriptionRules.validate(`   ${"a".repeat(200)}   `)).toBe(true);
  });

  it("uses 300 characters for questions and 1000 for answers", () => {
    expect(MAX_QUESTION_LENGTH).toBe(300);
    expect(MAX_ANSWER_LENGTH).toBe(1000);
  });

  it("asks for a question and an answer, with 'an' before the vowel", () => {
    expect(questionRules.validate("")).toBe("Enter a question.");
    expect(questionRules.validate("   ")).toBe("Enter a question.");
    expect(answerRules.validate("")).toBe("Enter an answer.");
    expect(answerRules.validate(" \n ")).toBe("Enter an answer.");
  });

  it("accepts a question of exactly 300 characters and refuses 301", () => {
    expect(questionRules.validate("q".repeat(300))).toBe(true);
    expect(questionRules.validate("q".repeat(301))).toBe(
      "Keep the question to 300 characters or fewer.",
    );
    expect(questionRules.validate(`  ${"q".repeat(300)}  `)).toBe(true);
  });

  it("accepts an answer of exactly 1000 characters and refuses 1001", () => {
    expect(answerRules.validate("a".repeat(1000))).toBe(true);
    expect(answerRules.validate("a".repeat(1001))).toBe(
      "Keep the answer to 1000 characters or fewer.",
    );
    expect(answerRules.validate(`  ${"a".repeat(1000)}  `)).toBe(true);
  });

  it("accepts ordinary text", () => {
    expect(questionRules.validate("What is a closure?")).toBe(true);
    expect(answerRules.validate("A function plus its scope.")).toBe(true);
    expect(nameRules.validate("JavaScript")).toBe(true);
    expect(titleRules.validate("Closures")).toBe(true);
    expect(descriptionRules.validate("How functions remember scope.")).toBe(
      true,
    );
  });
});
