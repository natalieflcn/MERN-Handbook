// PostToolUse hook: formats and lints a file after Claude writes or edits it.
// Prettier formats any file type it supports; ESLint then auto-fixes JS/TS files.
// Lint errors ESLint can't fix go to stderr with exit code 2, which hands them
// back to Claude so it can fix them. Files outside client/ are skipped, since
// that is where the tooling is installed.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!filePath) process.exit(0);

const projectRoot = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const clientDir = path.join(projectRoot, "client");
const relative = path.relative(clientDir, path.resolve(filePath));
if (relative.startsWith("..") || relative.startsWith("node_modules")) {
  process.exit(0);
}

const bin = (name) => path.join(clientDir, "node_modules", ".bin", name);
const run = (name, args) =>
  spawnSync(bin(name), args, { cwd: clientDir, encoding: "utf8" });

run("prettier", ["--write", "--ignore-unknown", relative]);

if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(relative)) {
  const lint = run("eslint", ["--fix", "--no-warn-ignored", relative]);
  if (lint.status === 1) {
    process.stderr.write(
      `ESLint found problems it could not auto-fix in ${relative}:\n${lint.stdout}`,
    );
    process.exit(2);
  }
}
