#!/usr/bin/env node
// Scaffolds a spec-driven repository from the bundled neutral template assets.
// Uses Node built-ins only (zero external dependencies).
//
//   node scripts/scaffold.mjs --mode <new|existing> --name "<Project Name>" [--target <dir>]
//                             [--spec-file SPEC.md] [--dry-run] [--force]
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const defaultTemplateDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "assets", "template");
const existingOnlyFiles = new Set(["scripts/lint-check.mjs"]);

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
}

function listFiles(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) return listFiles(fullPath, base);
      return [relative(base, fullPath).replaceAll("\\", "/")];
    });
}

function applyPlaceholders(relPath, content, { name, slug, specFile }) {
  if (relPath.startsWith("tests/tooling/")) return content;
  let updated = content
    .replaceAll("{{PROJECT_NAME}}", name)
    .replaceAll("{{Project name}}", name)
    .replaceAll("{{project-root}}", slug);
  if (specFile !== "SPEC.md") {
    if (relPath === "scripts/verify-spec-refs.mjs") {
      updated = updated.replace('join(root, "SPEC.md")', `join(root, ${JSON.stringify(specFile)})`);
    } else if (relPath.startsWith("docs/spec/")) {
      updated = updated.replaceAll("(../../SPEC.md)", `(../../${specFile})`);
    } else if (relPath === "AGENTS.md" || relPath === "CLAUDE.md" || relPath === "SPEC.md") {
      updated = updated.replaceAll("`SPEC.md`", `\`${specFile}\``);
    }
  }
  return updated;
}

function ensurePromptsExcluded(targetDir, dryRun) {
  const dotGit = join(targetDir, ".git");
  if (!existsSync(dotGit) || !statSync(dotGit).isDirectory()) return false;
  const excludePath = join(dotGit, "info", "exclude");
  const current = existsSync(excludePath) ? readFileSync(excludePath, "utf8") : "";
  const alreadyExcluded = current.split(/\r?\n/).some((line) => line.trim() === "docs/prompts/");
  if (alreadyExcluded) return false;
  if (!dryRun) {
    mkdirSync(dirname(excludePath), { recursive: true });
    const prefix = current.length > 0 && !current.endsWith("\n") ? "\n" : "";
    writeFileSync(excludePath, `${current}${prefix}docs/prompts/\n`);
  }
  return true;
}

/** Scaffolds template files into a new or existing repository without clobbering existing files. */
export function scaffoldProject({
  mode,
  name,
  target = process.cwd(),
  specFile = "SPEC.md",
  dryRun = false,
  force = false,
  templateDir = defaultTemplateDir,
}) {
  if (!["new", "existing"].includes(mode)) {
    throw new Error(`Invalid --mode "${mode ?? ""}". Use --mode new or --mode existing.`);
  }
  const projectName = String(name ?? "").trim();
  if (!projectName) throw new Error("Missing --name \"<Project Name>\".");
  if (!/^[A-Za-z0-9._-]+\.md$/.test(specFile)) {
    throw new Error(`Invalid --spec-file "${specFile}". Use a plain .md filename with no path separators.`);
  }
  if (!existsSync(templateDir)) {
    throw new Error(`Template assets directory not found: ${templateDir}`);
  }

  const targetDir = resolve(target);
  const slug = slugify(projectName);
  const files = listFiles(templateDir).filter((rel) => mode === "existing" || !existingOnlyFiles.has(rel));
  const created = [];
  const sidecars = [];
  const overwritten = [];
  const conflicts = [];

  const plan = files.map((rel) => {
    const destRel = rel === "SPEC.md" ? specFile : rel;
    const destPath = join(targetDir, destRel);
    const exists = existsSync(destPath);
    if (exists && !force) {
      if (mode === "new") conflicts.push(destRel);
      else return { rel, destRel: `${destRel}.template`, destPath: `${destPath}.template`, kind: "sidecar" };
    }
    return { rel, destRel, destPath, kind: exists ? "overwritten" : "created" };
  });

  if (conflicts.length) {
    throw new Error(
      `Refusing to overwrite existing files in --mode new: ${conflicts.join(", ")}. `
      + "Use --mode existing to write .template sidecars, or --force to overwrite.",
    );
  }

  for (const item of plan) {
    const raw = readFileSync(join(templateDir, item.rel), "utf8");
    const rendered = applyPlaceholders(item.rel, raw, { name: projectName, slug, specFile });
    if (!dryRun) {
      mkdirSync(dirname(item.destPath), { recursive: true });
      writeFileSync(item.destPath, rendered);
    }
    if (item.kind === "created") created.push(item.destRel);
    else if (item.kind === "sidecar") sidecars.push(item.destRel);
    else overwritten.push(item.destRel);
  }

  const excludedPrompts = ensurePromptsExcluded(targetDir, dryRun);
  return { targetDir, mode, name: projectName, specFile, dryRun, created, sidecars, overwritten, excludedPrompts };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      mode: { type: "string" },
      name: { type: "string" },
      target: { type: "string", default: process.cwd() },
      "spec-file": { type: "string", default: "SPEC.md" },
      "dry-run": { type: "boolean", default: false },
      force: { type: "boolean", default: false },
    },
  });
  try {
    const summary = scaffoldProject({
      mode: values.mode,
      name: values.name,
      target: values.target,
      specFile: values["spec-file"],
      dryRun: values["dry-run"],
      force: values.force,
    });
    const verb = summary.dryRun ? "Would create" : "Created";
    console.log(`${verb} ${summary.created.length} file(s) in ${summary.targetDir} (${summary.mode} mode).`);
    if (summary.overwritten.length) {
      console.log(`${summary.dryRun ? "Would overwrite" : "Overwrote"} ${summary.overwritten.length} file(s).`);
    }
    if (summary.sidecars.length) {
      console.log(`\nExisting files preserved (${summary.sidecars.length} .template sidecar(s) to merge):`);
      for (const file of summary.sidecars) console.log(`  - ${file}`);
    }
    if (summary.excludedPrompts) {
      console.log(summary.dryRun ? "\nWould add docs/prompts/ to .git/info/exclude."
        : "\nAdded docs/prompts/ to .git/info/exclude.");
    }
    if (!summary.dryRun) {
      console.log("\nNext steps:");
      console.log("  1. Initialize git if needed (`git init`), then run `node scripts/gate.mjs`.");
      if (summary.sidecars.length) {
        console.log("  2. Merge the .template sidecars into your existing files and delete the sidecars.");
      }
      console.log(`  3. Open ${summary.specFile} and begin the architecture pass.`);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
