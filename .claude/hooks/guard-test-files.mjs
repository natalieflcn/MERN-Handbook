// PreToolUse hook for the test-writer agent: lets it write only test files
// (client/src/**/*.test.ts or .tsx) and its to-do file. Any other write is
// blocked with exit code 2, and the reason is sent back to the agent.
import { readFileSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

const projectRoot = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const relative = path.relative(projectRoot, path.resolve(filePath));

const isTestFile =
  relative.startsWith(`client${path.sep}src${path.sep}`) &&
  /\.test\.tsx?$/.test(relative);
const isTodoFile = relative === path.join(".claude", "contexts", "test-todos.md");

if (!isTestFile && !isTodoFile) {
  process.stderr.write(
    `Blocked: the test-writer agent may only write client/src/**/*.test.ts(x) files and .claude/contexts/test-todos.md, not ${relative}. ` +
      "If the code under test needs a change, report it instead of making it.",
  );
  process.exit(2);
}
