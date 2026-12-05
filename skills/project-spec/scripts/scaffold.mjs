#!/usr/bin/env node
// Scaffolds a spec-driven repository from the bundled neutral template assets.
// Supports project types, stack presets, strictness levels and optional module toggles.
// Uses Node built-ins only (zero external dependencies).
//
//   node scripts/scaffold.mjs --mode <new|existing> --name "<Project Name>"
//                             [--type fullstack|backend-api|frontend|cli-library]
//                             [--stack custom|node-ts|python|go|dotnet-next|rust]
//                             [--strictness standard|lightweight]
//                             [--no-ui] [--no-docker] [--docker] [--no-ci] [--agents-only]
//                             [--target <dir>] [--spec-file SPEC.md] [--dry-run] [--force]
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
import {
  cliInterfaceStub,
  noDockerInfraStub,
  nonUiFrontendStub,
  nonUiFrontendTestingStub,
  stackPresets,
  validStacks,
  validStrictness,
  validTypes,
} from "./presets.mjs";

const defaultTemplateDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "assets", "template");
const existingOnlyFiles = new Set(["scripts/lint-check.mjs"]);
const uiOnlyFiles = new Set([
  ".agents/skills/accessibility/SKILL.md",
  "docs/design/direction.md",
  "docs/usability-test.md",
]);
const lightweightOmittedFiles = new Set([
  "docs/skills-catalog.md",
  "docs/usability-test.md",
  "docs/lessons.md",
]);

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

function resolveProfile({ type = "fullstack", stack = "custom", strictness = "standard", ui, docker, ci = true,
  agentsOnly = false }) {
  if (!validTypes.includes(type)) {
    throw new Error(`Invalid --type "${type}". Choose one of: ${validTypes.join(", ")}.`);
  }
  if (!validStacks.includes(stack)) {
    throw new Error(`Invalid --stack "${stack}". Choose one of: ${validStacks.join(", ")}.`);
  }
  if (!validStrictness.includes(strictness)) {
    throw new Error(`Invalid --strictness "${strictness}". Choose one of: ${validStrictness.join(", ")}.`);
  }
  const defaultUi = type === "fullstack" || type === "frontend";
  const defaultDocker = type === "fullstack" || type === "backend-api";
  return {
    type,
    stack,
    strictness,
    ui: ui ?? defaultUi,
    docker: docker ?? defaultDocker,
    ci,
    agentsOnly,
  };
}

function shouldIncludeFile(rel, mode, profile) {
  if (mode !== "existing" && existingOnlyFiles.has(rel)) return false;
  if (!profile.ui && uiOnlyFiles.has(rel)) return false;
  if (!profile.ci && rel === ".github/workflows/ci.yml") return false;
  if (profile.agentsOnly && rel === "CLAUDE.md") return false;
  if (profile.strictness === "lightweight" && lightweightOmittedFiles.has(rel)) return false;
  return true;
}

function applyStackPreset(relPath, content, stack) {
  const preset = stackPresets[stack];
  if (!preset || !preset.versionsTable) return content;

  if (relPath === "docs/spec/04-technology.md") {
    return content.replace(
      /(\| Component \| Version \/ Image \| Notes \|\r?\n\|---\|---\|---\|\r?\n)[\s\S]*?(\r?\n\r?\n### 4\.2)/,
      `$1${preset.versionsTable}$2`,
    );
  }
  if (relPath === "AGENTS.md") {
    return content
      .replace(
        /```bash\r?\n# TEMPLATE: the narrow commands[\s\S]*?```/,
        `\`\`\`bash\n# Stack preset: ${preset.label}\n${preset.fastLoop}\n\`\`\``,
      )
      .replace(
        /```bash\r?\n# TEMPLATE: the restore commands[\s\S]*?```/,
        `\`\`\`bash\n# Stack preset: ${preset.label}\n${preset.setup}\n\`\`\``,
      )
      .replace(
        /# TEMPLATE: the project's gate commands[\s\S]*?# node scripts\/audit-check\.mjs npm frontend[^\r\n]*/,
        `# Stack preset (${preset.label}) — enable each command as its phase lands:\n${preset.gateLines}`,
      );
  }
  if (relPath === "scripts/gate.mjs") {
    return content.replace(
      /  \/\/ TEMPLATE: the project's gate steps[\s\S]*?  \/\/ \["7\. Dependency audit"[^\r\n]*/,
      `  // Stack preset (${preset.label}) — enable each step as its phase lands:\n${preset.gateSteps}`,
    );
  }
  return content;
}

function tailorContent(relPath, content, { name, slug, specFile, profile }) {
  if (relPath.startsWith("tests/tooling/")) return content;
  if (!profile.ui && relPath === "docs/spec/09-frontend.md") return nonUiFrontendStub(name, specFile);
  if (!profile.ui && relPath === "docs/spec/10-frontend-testing.md") return nonUiFrontendTestingStub(name, specFile);
  if (!profile.docker && relPath === "docs/spec/05-infrastructure.md") return noDockerInfraStub(name, specFile);
  if (profile.type === "cli-library" && relPath === "docs/spec/06-api.md") return cliInterfaceStub(name, specFile);

  let updated = content
    .replaceAll("{{PROJECT_NAME}}", name)
    .replaceAll("{{Project name}}", name)
    .replaceAll("{{project-root}}", slug);

  updated = applyStackPreset(relPath, updated, profile.stack);

  if (!profile.ui) {
    if (relPath === "SPEC.md") {
      updated = updated
        .replace(/^\| UI, layout or styling \|[^\r\n]*\r?\n/m, "")
        .replace(/^\| A public page or SEO \|[^\r\n]*\r?\n/m, "");
    } else if (relPath === "docs/spec/11-workflow.md") {
      updated = updated.replace(/^\| `accessibility` \|[^\r\n]*\r?\n/m, "");
    }
  }
  if (profile.type === "cli-library" && relPath === "SPEC.md") {
    updated = updated.replace(
      "| An API route, auth or error codes | 6, 3.1, 8 | — |",
      "| A CLI command, public export or error code | 6, 3.1, 8 | — |",
    );
  }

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

/** Scaffolds template files into a new or existing repo tailored to project type, stack and toggles. */
export function scaffoldProject({
  mode,
  name,
  target = process.cwd(),
  specFile = "SPEC.md",
  type = "fullstack",
  stack = "custom",
  strictness = "standard",
  ui,
  docker,
  ci = true,
  agentsOnly = false,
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

  const profile = resolveProfile({ type, stack, strictness, ui, docker, ci, agentsOnly });
  const targetDir = resolve(target);
  const slug = slugify(projectName);
  const files = listFiles(templateDir).filter((rel) => shouldIncludeFile(rel, mode, profile));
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
    const rendered = tailorContent(item.rel, raw, { name: projectName, slug, specFile, profile });
    if (!dryRun) {
      mkdirSync(dirname(item.destPath), { recursive: true });
      writeFileSync(item.destPath, rendered);
    }
    if (item.kind === "created") created.push(item.destRel);
    else if (item.kind === "sidecar") sidecars.push(item.destRel);
    else overwritten.push(item.destRel);
  }

  const excludedPrompts = ensurePromptsExcluded(targetDir, dryRun);
  return {
    targetDir, mode, name: projectName, specFile, profile, dryRun,
    created, sidecars, overwritten, excludedPrompts,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      mode: { type: "string" },
      name: { type: "string" },
      target: { type: "string", default: process.cwd() },
      "spec-file": { type: "string", default: "SPEC.md" },
      type: { type: "string", default: "fullstack" },
      stack: { type: "string", default: "custom" },
      strictness: { type: "string", default: "standard" },
      ui: { type: "boolean" },
      "no-ui": { type: "boolean" },
      docker: { type: "boolean" },
      "no-docker": { type: "boolean" },
      "no-ci": { type: "boolean", default: false },
      "agents-only": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      force: { type: "boolean", default: false },
    },
  });
  try {
    const ui = values["no-ui"] ? false : values.ui;
    const docker = values["no-docker"] ? false : values.docker;
    const summary = scaffoldProject({
      mode: values.mode,
      name: values.name,
      target: values.target,
      specFile: values["spec-file"],
      type: values.type,
      stack: values.stack,
      strictness: values.strictness,
      ui,
      docker,
      ci: !values["no-ci"],
      agentsOnly: values["agents-only"],
      dryRun: values["dry-run"],
      force: values.force,
    });
    const verb = summary.dryRun ? "Would create" : "Created";
    const { type, stack, strictness } = summary.profile;
    console.log(
      `${verb} ${summary.created.length} file(s) in ${summary.targetDir} `
      + `(${summary.mode}, type=${type}, stack=${stack}, strictness=${strictness}).`,
    );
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
