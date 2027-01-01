#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const script = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(script), "..");
const defaultRunbook = "docs/spec/17-error-runbook.md";
const required = ["Paths", "Root Cause", "Pre-Task Rule", "Pre-Submit Check", "Proof / Gate"];
const entryHeading = /^####\s+(ERR-\d{2,})\s+((?:\[[a-z0-9][a-z0-9-]*\]\s*)+)(?:—|--|-)\s+(\S.*)$/;

function isRepoPath(path) {
  const name = path.replace(/^(?:\.\/)+/, "");
  return name.trim().length > 0 && !/^(?:\/|[a-z]:)|[\0\\]|(?:^|\/)\.\.(?:\/|$)/i.test(name);
}

// Translate only the ledger's glob syntax. Keep literals such as dots and parentheses literal.
export function compilePathGlob(glob) {
  if (!isRepoPath(glob) || glob.includes("***")) throw new Error("invalid repo-relative POSIX glob");
  glob = glob.replace(/^(?:\.\/)+/, "");
  let source = "";
  let brace = false;
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (glob.startsWith("**/", i)) {
      source += "(?:.+/)?";
      i += 2;
    } else if (glob.startsWith("**", i)) {
      source += ".*";
      i++;
    } else if (char === "*") {
      source += "[^/]*";
    } else if (char === "?") {
      source += "[^/]";
    } else if (char === "[") {
      const end = glob.indexOf("]", i + 1);
      const items = glob.slice(i + 1, end);
      if (end < 0 || !items || items.includes("/") || items.includes("[")) {
        throw new Error("invalid character class");
      }
      source += "(?!/)[" + items + "]";
      i = end;
    } else if (char === "{") {
      if (brace) throw new Error("nested braces");
      brace = true;
      source += "(?:";
    } else if (char === "," && brace) {
      source += "|";
    } else if (char === "}" && brace) {
      brace = false;
      source += ")";
    } else if (char === "}" || char === "]") {
      throw new Error("unmatched closing bracket or brace");
    } else {
      source += ".+^$()|".includes(char) ? "\\" + char : char;
    }
  }
  if (brace) throw new Error("unclosed brace");
  if (glob.endsWith("/")) source += ".*";
  else if (!/[*?{\[]/.test(glob)) source += "(?:/.*)?";
  return new RegExp("^" + source + "$", "u");
}

function parseFields(lines, report) {
  const fields = new Map();
  let current;
  for (const line of lines) {
    const field = line.match(/^\s*-\s+\*\*([^:]+):\*\*(.*)$/);
    if (field) {
      current = field[1];
      if (fields.has(current)) report(`duplicate field ${current}`);
      fields.set(current, field[2].trim());
    } else if (line.startsWith("#")) {
      current = undefined;
    } else if (current && /^\s+\S/.test(line)) {
      fields.set(current, (fields.get(current) + " " + line.trim()).trim());
    }
  }
  for (const name of required) {
    if (!fields.get(name)?.trim()) report(`missing or empty ${name}`);
  }
  return fields;
}

function tokens(value, name, report) {
  if (!value) return [];
  const paths = [...value.matchAll(/`([^`]*)`/g)].map((match) => match[1]);
  if (!paths.length || value.split("`").length % 2 === 0) report(`${name} requires backticked paths`);
  return paths;
}

function validateEntry(entry, proofExists, problems) {
  const report = (message) => problems.push(`${entry.id}: ${message}`);
  const fields = parseFields(entry.lines, report);
  const paths = tokens(fields.get("Paths"), "Paths", report);
  const patterns = [];
  for (const glob of paths) {
    try {
      patterns.push(compilePathGlob(glob));
    } catch (error) {
      report(`invalid Paths glob "${glob}": ${error.message}`);
    }
  }
  const proofs = tokens(fields.get("Proof / Gate"), "Proof / Gate", report);
  for (const path of proofs) {
    if (!isRepoPath(path) || /[*?]/.test(path)) report(`invalid Proof / Gate path "${path}"`);
    else if (!proofExists(path)) report(`missing Proof / Gate file or not a file: ${path}`);
  }
  return {
    id: entry.id, tags: entry.tags, title: entry.title, paths, patterns, proofs,
    rootCause: fields.get("Root Cause"),
    preTaskRule: fields.get("Pre-Task Rule"),
    preSubmitCheck: fields.get("Pre-Submit Check"),
  };
}

function headingError(line) {
  if (!/^####\s+ERR-\d{2,}(?:\s|$)/.test(line)) return "invalid ERR-xx ID (expected at least two digits)";
  if (/^####\s+ERR-\d+\s+(?:\[[a-z0-9][a-z0-9-]*\]\s*)+(?:—|--|-)?\s*$/.test(line)) {
    return "empty ERR-xx title";
  }
  return "missing or malformed [tag] list or title separator";
}

export function parseErrRunbook(markdown, { maxActive = 25, proofExists = () => true } = {}) {
  const problems = [];
  const entries = [];
  const ids = new Set();
  let active = false;
  let found = false;
  let entry;
  // A scaffold may contain a commented example. Preserve line numbers for diagnostics.
  const visible = markdown.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ""));
  for (const [index, line] of visible.split(/\r?\n/).entries()) {
    const report = (message) => problems.push(`Line ${index + 1}: ${message}`);
    if (/^#{2,3}(?:\s|$)/.test(line)) {
      active = /^###\s+17\.2(?:\s|$)/.test(line);
      if (active && found) report("duplicate ### 17.2 active ledger");
      if (active) found = true;
      entry = undefined;
    } else if (/^####(?:\s|$)/.test(line)) {
      entry = undefined;
      if (!active) {
        if (/^####\s+ERR/.test(line)) report(`misplaced ERR heading outside Section 17.2: ${line}`);
        continue;
      }
      const match = line.match(entryHeading);
      if (!match) {
        report(`${headingError(line)}: ${line}`);
        continue;
      }
      const [, id, tags, title] = match;
      if (ids.has(id)) report(`duplicate ID ${id}`);
      ids.add(id);
      entry = { id, tags: tags.trim(), title: title.trim(), lines: [] };
      entries.push(entry);
    } else if (entry) {
      entry.lines.push(line);
    }
  }
  if (!found) problems.push("Missing ### 17.2 active ledger heading");
  if (entries.length > maxActive) problems.push(`${entries.length} active ERR-xx entries exceed limit ${maxActive}`);
  const validated = entries.map((item) => validateEntry(item, proofExists, problems));
  if (problems.length) throw new Error(problems.join("\n"));
  return validated;
}

function normalizeFiles(files) {
  const paths = files.map((path) => path.trim().replaceAll("\\", "/").replace(/^(?:\.\/)+/, ""));
  return [...new Set(paths.filter(Boolean))].sort();
}

export function matchErrEntries(entries, files) {
  const paths = normalizeFiles(files);
  return entries.flatMap((entry) => {
    const matched = paths.filter((path) => entry.patterns.some((pattern) => pattern.test(path)));
    return matched.length ? [{ ...entry, files: matched }] : [];
  });
}

function changedFiles(cwd, base) {
  // Keep Git's non-repository diagnostic stable on localized workstations.
  const env = { ...process.env, LC_ALL: "C" };
  function git(...args) {
    const result = spawnSync("git", args, { cwd, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr.trim() || `git ${args[0]} failed`);
    return result.stdout;
  }

  const files = [];
  function collect(...args) {
    for (const file of git(...args).split("\0")) if (file) files.push(file);
  }
  const diff = (...args) => collect("diff", "--name-only", "-z", ...args, "--");
  if (base !== undefined) {
    try {
      const revision = git("rev-parse", "--verify", "--end-of-options", `${base}^{commit}`).trim();
      diff(`${revision}...HEAD`);
    } catch (error) {
      throw new Error(`Cannot compare --base ${base} with HEAD: ${error.message}`);
    }
    diff("HEAD");
    diff("--cached");
  } else {
    try {
      if (git("rev-parse", "--is-inside-work-tree").trim() !== "true") return [];
    } catch (error) {
      if (/not a git repository/i.test(error.message)) return [];
      throw error;
    }
    // An unborn branch has an index but no HEAD tree.
    if (git("rev-parse", "--revs-only", "HEAD").trim()) diff("HEAD");
    else {
      diff();
      diff("--cached");
    }
  }
  collect("ls-files", "--others", "--exclude-standard", "-z");
  return files;
}

function printMatches(entries, files) {
  const matches = matchErrEntries(entries, files);
  if (!matches.length) {
    console.log(`No diff-matched ERR-xx tripwires for ${files.length} changed file(s).`);
    return;
  }
  console.log(`Diff-Matched ERR-xx Tripwires (${matches.length} matched across ${files.length} changed file(s)):`);
  for (const item of matches) {
    console.log(`- ${item.id} ${item.tags} — ${item.title}`);
    console.log(`  Matched files: ${item.files.join(", ")}`);
    console.log(`  Pre-Task Rule: ${item.preTaskRule}`);
    console.log(`  Pre-Submit Check: ${item.preSubmitCheck}`);
    console.log(`  Proof / Gate: ${item.proofs.join(", ")}`);
  }
}

export function runCli(args = process.argv.slice(2)) {
  const { values } = parseArgs({
    args,
    options: {
      root: { type: "string" },
      runbook: { type: "string" },
      files: { type: "string", multiple: true },
      base: { type: "string" },
      "max-active": { type: "string", default: "25" },
    },
  });
  const limit = values["max-active"];
  const maxActive = Number(limit);
  if (!/^\d+$/.test(limit) || !Number.isSafeInteger(maxActive)) {
    throw new Error("--max-active must be a non-negative integer");
  }
  const cwd = resolve(process.cwd());
  const local = cwd !== repoRoot && (existsSync(join(cwd, defaultRunbook)) || existsSync(join(cwd, ".git")));
  const root = values.root !== undefined ? resolve(values.root) : local ? cwd : repoRoot;
  const name = values.runbook;
  const path = name === undefined ? join(root, defaultRunbook)
    : isAbsolute(name) || existsSync(resolve(cwd, name)) ? resolve(cwd, name) : resolve(root, name);
  if (!existsSync(path)) throw new Error(`Missing error runbook: ${path}`);
  const entries = parseErrRunbook(readFileSync(path, "utf8"), {
    maxActive,
    proofExists: (proof) => {
      const file = resolve(root, proof);
      return existsSync(file) && statSync(file).isFile();
    },
  });
  const explicit = values.files?.flatMap((list) => list.split(/[\r\n,]+/)) ?? [];
  const files = values.files && values.base === undefined ? explicit : explicit.concat(changedFiles(root, values.base));
  console.log(`Error runbook OK: ${entries.length}/${maxActive} active ERR-xx entries validated.`);
  printMatches(entries, normalizeFiles(files));
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  try {
    runCli();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
