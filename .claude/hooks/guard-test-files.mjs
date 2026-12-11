// PreToolUse hook for the testing agents: lets them write only test files
// (client/src/**/*.test.ts or .tsx, and server/test/**/*.test.ts). The agent's role is the first
// argument:
//   writer  (test-writer): test files only.
//   runner  (test-runner): test files and its to-do file,
//           .claude/contexts/test-todos.md.
// Any other write is blocked with exit code 2, and the reason is sent back
// to the agent.
import { readFileSync } from "node:fs";
import path from "node:path";

const role = process.argv[2] === "runner" ? "runner" : "writer";
const agentName = role === "runner" ? "test-runner" : "test-writer";

const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

const projectRoot = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const relative = path.relative(projectRoot, path.resolve(filePath));

const isTestFile =
  (relative.startsWith(`client${path.sep}src${path.sep}`) &&
    /\.test\.tsx?$/.test(relative)) ||
  (relative.startsWith(`server${path.sep}test${path.sep}`) &&
    /\.test\.ts$/.test(relative));
const isTodoFile = relative === path.join(".claude", "contexts", "test-todos.md");

if (isTestFile || (role === "runner" && isTodoFile)) process.exit(0);

const allowed =
  role === "runner"
    ? "client/src/**/*.test.ts(x) and server/test/**/*.test.ts files and .claude/contexts/test-todos.md"
    : "client/src/**/*.test.ts(x) and server/test/**/*.test.ts files";
const advice =
  role === "runner"
    ? "If the code under test needs a change, report it instead of making it."
    : "If the code under test needs a change, or you have an open question, put it in your report; the test-runner records to-dos.";
process.stderr.write(
  `Blocked: the ${agentName} agent may only write ${allowed}, not ${relative}. ${advice}`,
);
process.exit(2);
