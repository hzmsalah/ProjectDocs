#!/usr/bin/env node
// Standalone verification script bundled inside the public `project-spec` repository.
// Validates plugin manifests, skill frontmatter, and runs end-to-end smoke checks for
// inspect-repo, scaffold, check-spec-ready, upgrade and segment-docs using Node built-ins only.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillScripts = join(root, "skills", "project-spec", "scripts");

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

function initGit(dir) {
  assert.equal(run("git", ["init", "--initial-branch=main"], dir).status, 0);
  assert.equal(run("git", ["config", "user.email", "ci@example.invalid"], dir).status, 0);
  assert.equal(run("git", ["config", "user.name", "Plugin CI"], dir).status, 0);
  assert.equal(run("git", ["config", "core.autocrlf", "false"], dir).status, 0);
}

// 1. Validate manifests, logo and license.
const agy = JSON.parse(readFileSync(join(root, ".antigravity-plugin", "plugin.json"), "utf8"));
const claude = JSON.parse(readFileSync(join(root, ".claude-plugin", "plugin.json"), "utf8"));
assert.equal(agy.name, "project-spec");
assert.equal(claude.name, "project-spec");
assert.equal(agy.version, claude.version);
assert.ok(existsSync(join(root, agy.logo)), `Missing logo: ${agy.logo}`);
assert.ok(existsSync(join(root, "LICENSE")), "Missing LICENSE");
assert.ok(existsSync(join(root, "USE-CASES.md")), "Missing USE-CASES.md");
assert.ok(existsSync(join(root, "skills", "project-spec", "SKILL.md")));
assert.ok(existsSync(join(root, "skills", "team-profile", "SKILL.md")));

// 2. Smoke-test inspect-repo, segment-docs, scaffold, gate, check-spec-ready and upgrade in temp dirs.
const work = mkdtempSync(join(tmpdir(), "project-spec-verify-"));
try {
  // New Python backend API scaffold + gate + check-spec-ready + upgrade.
  const apiDir = join(work, "api");
  mkdirSync(apiDir, { recursive: true });
  initGit(apiDir);
  assert.equal(
    run(process.execPath, [
      join(skillScripts, "scaffold.mjs"),
      "--mode", "new", "--name", "Sample API", "--type", "backend-api", "--stack", "python", "--target", apiDir,
    ], root).status,
    0,
  );
  assert.equal(run("git", ["add", "."], apiDir).status, 0);
  for (const args of [
    ["scripts/verify-spec-refs.mjs"],
    ["scripts/check-err-runbook.mjs"],
    ["scripts/check-line-length.mjs"],
    ["scripts/check-secrets.mjs"],
    ["--test", "tests/tooling/audit-check.test.mjs", "tests/tooling/line-length.test.mjs", "tests/tooling/err-runbook.test.mjs"],
    ["scripts/check-spec-ready.mjs", "--report"],
  ]) {
    const check = run(process.execPath, args, apiDir);
    assert.equal(check.status, 0, `${args.join(" ")} failed:\n${check.stdout}\n${check.stderr}`);
  }
  const upgrade = run(process.execPath, [join(skillScripts, "upgrade.mjs"), "--target", apiDir], root);
  assert.equal(upgrade.status, 0, upgrade.stderr);

  // Lightweight + agents-only + custom spec filename scaffold + upgrade of missing 17-error-runbook.md.
  const lightDir = join(work, "light");
  mkdirSync(lightDir, { recursive: true });
  initGit(lightDir);
  assert.equal(
    run(process.execPath, [
      join(skillScripts, "scaffold.mjs"),
      "--mode", "new", "--name", "Lean App", "--strictness", "lightweight",
      "--agents-only", "--spec-file", "GUIDE.md", "--target", lightDir,
    ], root).status,
    0,
  );
  assert.equal(run("git", ["add", "."], lightDir).status, 0);
  for (const args of [
    ["scripts/verify-spec-refs.mjs"],
    ["scripts/check-err-runbook.mjs", "--files", "src/index.ts"],
    ["scripts/check-spec-ready.mjs", "--report"],
  ]) {
    const check = run(process.execPath, args, lightDir);
    assert.equal(check.status, 0, `lightweight ${args.join(" ")} failed:\n${check.stdout}\n${check.stderr}`);
  }
  rmSync(join(lightDir, "docs", "spec", "17-error-runbook.md"));
  const applyMissing17 = run(
    process.execPath,
    [join(skillScripts, "upgrade.mjs"), "--target", lightDir, "--apply"],
    root,
  );
  assert.equal(applyMissing17.status, 0, applyMissing17.stderr);
  assert.ok(existsSync(join(lightDir, "docs", "spec", "17-error-runbook.md")));

  // Messy repo inspect + segment-docs.
  const messyDir = join(work, "messy");
  mkdirSync(messyDir, { recursive: true });
  initGit(messyDir);
  writeFileSync(join(messyDir, "README.md"), "# Messy\nSee [notes](OLD.md).\n");
  writeFileSync(join(messyDir, "OLD.md"), "# Old notes\nDetails.\n");
  assert.equal(run("git", ["add", "."], messyDir).status, 0);
  assert.equal(run("git", ["commit", "-m", "Init"], messyDir).status, 0);

  const inspect = run(process.execPath, [join(skillScripts, "inspect-repo.mjs"), "--target", messyDir, "--json"], root);
  assert.equal(inspect.status, 0, inspect.stderr);
  assert.equal(JSON.parse(inspect.stdout).docs.length, 2);

  const planPath = join(work, "plan.json");
  writeFileSync(planPath, JSON.stringify([{ from: "OLD.md", to: "docs/history/old.md", kind: "history" }]));
  const seg = run(process.execPath, [
    join(skillScripts, "segment-docs.mjs"), "--target", messyDir, "--plan", planPath,
  ], root);
  assert.equal(seg.status, 0, seg.stderr);
  assert.match(readFileSync(join(messyDir, "README.md"), "utf8"), /\(docs\/history\/old\.md\)/);
  assert.match(readFileSync(join(messyDir, "docs", "history", "old.md"), "utf8"), /^History, not specification\./);
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`Plugin verification OK (project-spec v${agy.version}).`);
