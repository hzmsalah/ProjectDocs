import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { compilePathGlob, matchErrEntries, parseErrRunbook } from "../../scripts/check-err-runbook.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const checker = join(root, "scripts/check-err-runbook.mjs");
const runbook = "docs/spec/17-error-runbook.md";
const ledger = "### 17.2 Active Regression Ledger\n";
const graduated = "### 17.3 Graduated Gate Ratchets\n";
const heading = "#### ERR-01 [ui] [data-flow] — Retain selections";
const proof = "tests/selection.test.mjs";

function cli(cwd, ...args) {
  const result = spawnSync(process.execPath, [checker, ...args], { cwd, encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

function success(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  return result.stdout;
}

function failure(result, pattern) {
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, pattern);
  assert.doesNotMatch(result.stderr, /\n\s+at /);
}

function fixture(t) {
  const parent = resolve(tmpdir());
  const dir = mkdtempSync(join(parent, "err-runbook-"));
  t.after(() => {
    assert.equal(dirname(resolve(dir)), parent);
    rmSync(dir, { recursive: true, force: true });
  });
  const write = (name, text) => {
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  write(proof, "");
  return { dir, write };
}

function entry(number = 1) {
  return [
    heading.replace("01", String(number).padStart(2, "0")),
    "- **Paths:** `src/**`,",
    "  `lib/{one,two}.ts`",
    "- **Root Cause:** Refresh cleared the selection.",
    "- **Pre-Task Rule:** Keep the",
    "  current selection.",
    "- **Pre-Submit Check:** Select an item.",
    "  Refresh and verify the selection.",
    "- **Proof / Gate:** `" + proof + "`",
    "",
  ].join("\n");
}

function matchedIds(output) {
  return [...output.matchAll(/^- (ERR-\d+) /gm)].map((match) => match[1]);
}

test("the project ledger validates with the starter cap and accepts future confirmed entries", () => {
  const entries = parseErrRunbook(readFileSync(join(root, runbook), "utf8"));
  const output = success(cli(root, "--files", "docs/brief.md"));
  assert.ok(output.startsWith(`Error runbook OK: ${entries.length}/25 active ERR-xx entries validated.`));
});

test("an empty starter and unrelated paths print an explicit no-match summary", (t) => {
  const { dir, write } = fixture(t);
  write(runbook, ledger + graduated);
  const empty = success(cli(dir, "--files", "src/app.ts"));
  assert.match(empty, /^Error runbook OK: 0\/25 active ERR-xx entries validated\./);
  write(runbook, ledger + entry());
  const out = success(cli(dir, "--files", "docs/brief.md"));
  assert.ok(out.includes("No diff-matched ERR-xx tripwires for 1 changed file(s)."));
});

test("glob syntax keeps directory boundaries, literal metacharacters and zero-depth matches", () => {
  const cases = [
    ["build/(ui)+.ts", ["build/(ui)+.ts"], ["build/ui.ts", "build/(ui)+Xts"]],
    ["src", ["src", "src/app.ts"], ["src2/app.ts", "other/src"]],
    ["./src/feature", ["src/feature/command.js"], ["src/feature2/command.js"]],
    ["deploy/ui/", ["deploy/ui/x/y"], ["deploy/ui-old/x"]],
    ["**/app.ts", ["app.ts", "deep/app.ts"], ["app.tsx"]],
    ["src/**/test?.{ts,js}", ["src/test1.ts", "src/a/b/test2.js"], ["src/test.js", "src/test/.js"]],
    ["src/**", ["src/file", "src/a/b/c"], ["src", "src1/file"]],
    ["**", ["file", "path/to/file"], []],
    ["app/*.[jt]s", ["app/.js", "app/entry.ts"], ["app/lib/entry.js", "app/entry.rs"]],
    ["src/[a-z0-9_-]?", ["src/p1", "src/9x", "src/-x"], ["src/AB", "src//x"]],
  ];
  for (const [glob, yes, no] of cases) {
    const pattern = compilePathGlob(glob);
    for (const file of yes) assert.ok(pattern.test(file), `${glob} should match ${file}`);
    for (const file of no) assert.ok(!pattern.test(file), `${glob} should exclude ${file}`);
  }
});

test("wrapped fields, tag syntax, alternate separators and normalized file lists", (t) => {
  const { dir, write } = fixture(t);
  const text = ledger + entry() + entry(2).replace("—", "--") + entry(101).replace("—", "-");
  const entries = parseErrRunbook(text.replaceAll("\n", "\r\n"));
  assert.deepEqual(entries.map((item) => item.id), ["ERR-01", "ERR-02", "ERR-101"]);
  assert.equal(entries[0].tags, "[ui] [data-flow]");
  assert.equal(entries[0].title, "Retain selections");
  assert.equal(entries[0].preTaskRule, "Keep the current selection.");
  assert.equal(entries[0].preSubmitCheck, "Select an item. Refresh and verify the selection.");
  const indented = entry().replace("Rule:** Keep", "Rule:**\n  Keep");
  assert.equal(parseErrRunbook(ledger + indented)[0].preTaskRule, "Keep the current selection.");
  assert.deepEqual(matchErrEntries(entries, ["./lib\\two.ts", "lib/two.ts"])[0].files, ["lib/two.ts"]);
  write(runbook, ledger + entry());
  const out = success(cli(dir, "--files", " ./src\\b.ts,lib/one.ts\r\nsrc/a.ts ", "--files", "src/a.ts,ignored"));
  assert.deepEqual(matchedIds(out), ["ERR-01"]);
  assert.match(out, /1 matched across 4 changed file/);
  assert.ok(out.includes("Matched files: lib/one.ts, src/a.ts, src/b.ts"));
  assert.ok(out.includes("Pre-Task Rule: Keep the current selection."));
  assert.ok(out.includes("Pre-Submit Check: Select an item. Refresh and verify the selection."));
  assert.ok(out.includes("Proof / Gate: " + proof));
});

test("root and runbook overrides resolve from cwd, explicit root and absolute paths outside Git", (t) => {
  const { dir, write } = fixture(t);
  const other = fixture(t);
  write(runbook, ledger + entry());
  write("alternative.md", ledger + entry(2));
  assert.match(success(cli(dir)), /No diff-matched ERR-xx tripwires for 0 changed file/);
  const args = ["--root", dir, "--files", "src/x"];
  assert.deepEqual(matchedIds(success(cli(other.dir, ...args))), ["ERR-01"]);
  const relative = [...args, "--runbook", "alternative.md"];
  assert.deepEqual(matchedIds(success(cli(other.dir, ...relative))), ["ERR-02"]);
  other.write("alternative.md", ledger + entry(3).replace(proof, "alternative.md"));
  assert.deepEqual(matchedIds(success(cli(other.dir, ...relative))), ["ERR-03"]);
  const absolute = join(dir, "alternative.md");
  assert.deepEqual(matchedIds(success(cli(other.dir, ...args, "--runbook", absolute))), ["ERR-02"]);
  failure(cli(dir, "--runbook", "absent.md"), /absent\.md/);
  failure(cli(dir, "--base", "main"), /--base/);
});

test("Git includes unborn, staged, working, untracked and base-only changes without ignored files", (t) => {
  const { dir, write } = fixture(t);
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe" });
  const commit = () => git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid",
    "commit", "--no-gpg-sign", "-m", "Fixture");
  git("init", "--initial-branch=fixture");
  write("book.md", ledger + entry());
  write(".gitignore", "src/ignored.ts\n");
  write("src/staged.ts", "base");
  write("src/working.ts", "base");
  git("add", ".");
  write("src/ignored.ts", "ignored");
  write("src/working.ts", "edited");
  const check = (...args) => success(cli(dir, "--runbook", "book.md", ...args));
  assert.match(check(), /Matched files: src\/staged.ts, src\/working.ts\r?\n/);
  git("add", ".");
  commit();
  write("src/branch.ts", "branch");
  git("add", ".");
  commit();
  write("src/staged.ts", "staged");
  git("add", "src/staged.ts");
  write("src/working.ts", "modified");
  write("src/new, file.ts", "untracked");
  const local = "src/new, file.ts, src/staged.ts, src/working.ts";
  const output = check();
  assert.ok(output.includes("Matched files: " + local));
  assert.match(output, /1 matched across 3 changed file/);
  const branch = check("--base", "HEAD~1");
  assert.ok(branch.includes("Matched files: src/branch.ts, " + local));
  assert.match(branch, /1 matched across 4 changed file/);
  failure(cli(dir, "--runbook", "book.md", "--base", "absent-ref"), /--base absent-ref/);
});

test("every proof must be a real repo-relative file, even for unmatched entries", (t) => {
  const { dir, write } = fixture(t);
  for (const path of ["missing.mjs", "tests", "../other.ts", "D:/proof", "/tmp/x", "a\\b", "src/*", "a?", ""]) {
    write(runbook, ledger + entry().replace(proof, proof + "`,\n  `" + path));
    const result = cli(dir, "--files", "elsewhere");
    failure(result, /ERR-01: .*Proof \/ Gate/);
    assert.ok(result.stderr.includes(path));
  }
  write(runbook, ledger + entry().replace("`" + proof + "`", proof));
  failure(cli(dir), /Proof \/ Gate requires backticked/);
});

test("invalid globs fail at validation time even with no changed files", (t) => {
  const { dir, write } = fixture(t);
  const invalid = [
    "", "a\0b", "/abs", "C:/abs", "\\root", "a\\b", "src/..", "../x", "src/../x", "src/***", "bad\\",
    "[a", "a]", "[]", "[a/b]", "[z-a]", "a{b,c", "a}", "{{a,b},c}",
  ];
  for (const glob of invalid) assert.throws(() => compilePathGlob(glob), undefined, glob);
  const badPaths = ["`[bad`", "`../x`", "`src\\file`", "", "src/*", "`src/**`, `[z-a]`"];
  for (const paths of badPaths) {
    write(runbook, ledger + entry().replace("`src/**`,\n  `lib/{one,two}.ts`", paths));
    failure(cli(dir), /ERR-01: .*Paths/);
  }
});

test("malformed entries identify broken IDs, tags, titles, missing fields and duplicates together", (t) => {
  const { dir, write } = fixture(t);
  const errors = [
    ["#### ERR-1 [tag] — Invalid", /invalid ERR-xx ID/],
    ["#### Notes", /invalid ERR-xx ID/],
    ["#### ERR-01 — No tags", /malformed \[tag\]/],
    ["#### ERR-01 [Bad_tag] — Wrong case", /malformed \[tag\]/],
    ["#### ERR-01 [tag] —   ", /empty ERR-xx title/],
  ];
  for (const [line, pattern] of errors) assert.throws(() => parseErrRunbook(ledger + line), pattern);
  for (const name of ["Paths", "Root Cause", "Pre-Task Rule", "Pre-Submit Check", "Proof / Gate"]) {
    const invalid = entry().replace(`- **${name}:**`, "- **Other:**");
    assert.throws(() => parseErrRunbook(ledger + invalid), (error) => error.message.includes(name));
  }
  const missing = entry().replace(/- \*\*Pre-Submit Check:.*\n  .*\n/, "");
  write(runbook, ledger + entry() + missing + "#### ERR-03 — No tag");
  const result = cli(dir);
  failure(result, /duplicate ID ERR-01/);
  assert.match(result.stderr, /malformed \[tag\]/);
  assert.match(result.stderr, /ERR-01: .*Pre-Submit Check/);
  assert.throws(() => parseErrRunbook(entry()), /Missing ### 17\.2/);
  assert.throws(() => parseErrRunbook(ledger + ledger), /duplicate ### 17\.2/);
});

test("only active entries count, graduated rows and commented examples stay out of the ledger", (t) => {
  const { dir, write } = fixture(t);
  const active = Array.from({ length: 25 }, (_, index) => entry(index + 1)).join("");
  const row = "| ERR-26 | Automated | Gate 0d |\n";
  write(runbook, ledger + active + graduated + row);
  assert.match(success(cli(dir)), /25\/25 active/);
  write(runbook, ledger + active + entry(26) + graduated);
  failure(cli(dir), /26 active .*25/);
  assert.match(success(cli(dir, "--max-active", "26")), /26\/26 active/);
  write(runbook, ledger + active + graduated + entry(26));
  const misplaced = cli(dir);
  failure(misplaced, /misplaced .*ERR-26/);
  assert.doesNotMatch(misplaced.stderr, /26 active/);
  assert.throws(() => parseErrRunbook(entry() + ledger), /misplaced/);
  assert.throws(() => parseErrRunbook(ledger + "## Other\n" + entry()), /misplaced/);
  write(runbook, ledger + "<!-- Example\n" + entry() + "-->\n" + graduated + row);
  assert.match(success(cli(dir, "--max-active", "0")), /0\/0 active/);
});

test("unknown options and non-integer or negative caps fail cleanly", (t) => {
  const { dir, write } = fixture(t);
  write(runbook, ledger);
  for (const value of ["-1", "1.5", "NaN", "Infinity", "", "9007199254740992"]) {
    failure(cli(dir, "--max-active=" + value), /--max-active/);
  }
  failure(cli(dir, "--bogus"), /--bogus/);
});
