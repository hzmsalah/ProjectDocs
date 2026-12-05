---
name: project-spec
description: >-
  Scaffold and architect a spec-driven repository with a 16-section specification,
  executable verification gate, and customizable review skills. Use when starting a
  new project, bringing an existing codebase under a normative spec and quality gate,
  or initializing SPEC.md, AGENTS.md, and docs/spec/.
license: MIT
compatibility: Requires Node.js 20+ and git for running the scaffolding and gate scripts.
---

# Project Spec: scaffold and architect a spec-driven repository

This skill initializes a repository with a single normative specification (`SPEC.md` + `docs/spec/`),
an executable verification gate (`scripts/gate.mjs` + `tests/tooling/`), and per-project agent
skills (`.agents/skills/`), then guides either a **new-project architecture pass** or an
**existing-codebase spec-from-code pass**.

Everything scaffolded into the target repository is editable and version-pinned inside that
repository. The specification is always written in English; talk to the user in their preferred
language (see `/team-profile`).

## 1. Confirm mode, name and target
Ask only what isn't already clear from the workspace:
1. **Mode:** `new` (starting from an idea or brief) or `existing` (a repository that already has code).
2. **Project name:** human-readable title used to replace `{{PROJECT_NAME}}` (and optionally a custom
   index filename if they want something other than `SPEC.md`).
3. **Target directory:** defaults to the current repository root.

If the target is an existing repository, recommend running `--dry-run` first so the user sees what
will be created and which existing files will get `.template` sidecars for safe manual merging.

## 2. Run the scaffolder
From this skill directory, run `scripts/scaffold.mjs` with Node:

```bash
# Preview first (recommended on existing repositories)
node scripts/scaffold.mjs --mode <new|existing> --name "<Project Name>" --target "<repo-path>" --dry-run

# Apply
node scripts/scaffold.mjs --mode <new|existing> --name "<Project Name>" --target "<repo-path>"
```

Optional flags:
- `--spec-file <Filename.md>`: renames `SPEC.md` and updates `scripts/verify-spec-refs.mjs` to match.
- `--force`: overwrites existing files instead of writing `.template` sidecars (never use on an
  existing repo without asking first).

What the script handles automatically:
- Copies the specification (`SPEC.md`, `docs/spec/01-overview.md` … `16-runbook.md`), entry points
  (`AGENTS.md`, `CLAUDE.md`), design and operations templates (`docs/brief-template.md`,
  `docs/design/direction.md`, `docs/lessons.md`, `docs/usability-test.md`, `docs/skills-catalog.md`),
  gate scripts (`scripts/`), tooling tests (`tests/tooling/`), CI starter (`.github/workflows/ci.yml`),
  formatting config (`.editorconfig`, `.gitattributes`), and per-project skills (`.agents/skills/`).
- In `existing` mode, also copies `scripts/lint-check.mjs` (per-file lint ratchet) and never clobbers
  pre-existing files — it writes `<file>.template` beside them so you can merge settings safely.
- Replaces `{{PROJECT_NAME}}` and `{{project-root}}` placeholders across text files.
- Appends `docs/prompts/` to `.git/info/exclude` when inside a git repository so working prompts stay
  out of version control.

If any `.template` sidecar files were created in `existing` mode (such as `.editorconfig.template` or
`.github/workflows/ci.yml.template`), merge the template's settings into the existing files and delete
the `.template` sidecars before continuing.

## 3. Run the starter verification gate
In the target repository, run:

```bash
node scripts/gate.mjs
```

Confirm all four built-in gate steps pass before writing the specification:
1. `0. Spec references` (`node scripts/verify-spec-refs.mjs`)
2. `0b. Line length` (`node scripts/check-line-length.mjs`)
3. `0c. Secrets and stray files` (`node scripts/check-secrets.mjs`)
4. `0d. Gate tooling tests` (`node --test tests/tooling/*.test.mjs`)

If the target is not a git repository yet, initialize it (`git init`) before running `gate.mjs`,
because `check-line-length.mjs` and `check-secrets.mjs` read the tracked file list from git.

## 4. Architect the specification

Follow **Path A** for a new project or **Path B** for an existing repository. Work on a dedicated
`spec/initial` branch, and record every deliberate choice as a **[DECISION]** in its section and in
Section 14.

### Path A: New project
1. **Brief:** if the user doesn't have `docs/brief.md` yet, help them fill in `docs/brief-template.md`
   (saving it as `docs/brief.md`). Focus on **what** and **why**, marking unknowns with `?`.
2. **Walk through Sections 1–16 in order**, asking about real choices and filling in `<!-- TEMPLATE: … -->`
   notes (then deleting each completed template note):

| Step | Fills in | User decides |
|---|---|---|
| a. Read the brief and surface ambiguities | Section 15 (open questions) | Answers to open questions |
| b. Product, audience, defaults, non-goals, glossary | Section 1 | Scope and defaults |
| c. Requirements and use cases, with stable IDs | Section 2 | Priorities and acceptance |
| d. Stack, verified versions and dependency allowlist | Section 4 | Replaceable stack choices |
| e. Architecture, data flow, infrastructure, config | Sections 3, 5 | Hosting and environments |
| f. API contract, access model, domain rules, schema | Sections 6, 7 | Business rules and edge cases |
| g. Design direction, tokens, layout, SEO, budget | Section 9, `docs/design/direction.md` | Visual direction and constraints |
| h. Testing, phase order, model tiers, Definition of Done | Sections 8, 10, 11.2, 12, 13 | Phase order and release scope |
| i. Decision log, risks, operations runbook | Sections 14, 15, 16 | Sign-off |

3. Check that risky decisions (core rules and money in Section 7, access in Section 6.2, security,
   gate and deployment) are approved by an authorized person before landing.
4. Re-run `node scripts/gate.mjs` and commit the finished specification on `spec/initial`.

### Path B: Existing codebase
Never silently change application code while writing the spec. Where existing code and desired
behaviour disagree, record it as an open question or bug in Section 15 and fix it later in a phase.

1. **Protect secrets first:** add the live site's hosts, IP addresses and database names to
   `scripts/check-secrets.mjs`, and run `node scripts/check-secrets.mjs` plus
   `node scripts/audit-check.mjs` for each stack. Fix critical live-site advisories on a hotfix branch
   first, or record dated exceptions in `scripts/audit-exceptions.json` and Section 14.
2. **Archive old notes:** move dated notes or legacy guides to `docs/history/`, starting each with
   `History, not specification.`
3. **Write the spec from the code** (use high reasoning effort when reading code to state facts):
   - Record what exists (`git ls-files`, data flow, config, routes, schema) in Sections 3, 5.1, 6, 7.9.
   - Mark requirements in Section 2 as `Built`, `Partly built`, or `Planned`.
   - Record installed versions and packages in Section 4, and current rules in Section 7.
   - Mark existing choices baked into code as **[FOUND]** (not re-decided) in their section and Section 14.
   - Run a UI audit against Sections 9 and 2.4 (including 200% text size and 200% zoom) and log gaps
     in Section 15.
4. **Install ratchets before changing code:** wire `.github/workflows/ci.yml`, `AGENTS.md`, and
   `scripts/gate.mjs` to the project's real build and test commands. Use
   `scripts/check-line-length.mjs --changed` and `node scripts/lint-check.mjs --init` so existing
   violations cannot grow, record starting counts in Section 15, add characterization tests for risky
   areas, and run a baseline mutation pass on core logic.
5. **Run a phased quality pass** to bring existing code into line, delete baselines once they hit zero,
   and switch to plain checks.

## 5. Day-to-day delivery loop
Once the spec lands, every phase follows the same rhythm:
1. Write a scoped task prompt with the repo's `.agents/skills/write-task-prompt/` skill.
2. Build one phase per branch (split into small parts), using the fast loop while iterating and
   running `node scripts/gate.mjs` before reporting.
3. Finish each task with `.agents/skills/phase-pr/`, reporting every gate command with its real result
   (`pass`, `fail`, `BLOCKED`, or `n/a (Phase N)`).
4. Run a fresh `.agents/skills/adversarial-review/` by an agent that did not write the code before
   marking the PR ready.
5. Update the spec map (Sections 0, 2, 3, 15), do owner QA in every language/theme/viewport, merge once
   CI is green, and deploy separately via the runbook (Section 16).
6. Offer `/team-profile` if the user hasn't set up their personal language and experience preferences yet.
