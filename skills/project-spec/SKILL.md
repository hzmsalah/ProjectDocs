---
name: project-spec
description: >-
  Scaffold, organize, and upgrade spec-driven repositories with a 17-section
  specification, path-filtered ERR-xx regression tripwire runbook, customizable
  project types, stack presets, module toggles, messy-codebase inspection, and
  automated doc segmentation. Use when starting a new project, taming a messy
  existing codebase or scattered docs, checking spec readiness, or upgrading
  scaffolded gate scripts.
license: MIT
compatibility: Requires Node.js 20+ and git for running the inspection, scaffolding, segmentation, upgrade and gate scripts.
---

# Project Spec: scaffold, organize and architect a spec-driven repository

This skill configures a repository with a single normative specification (`SPEC.md` + `docs/spec/`),
an executable verification gate (`scripts/gate.mjs` + `tests/tooling/`), and customizable per-project
review skills (`.agents/skills/`). It supports **new projects**, **messy existing codebases** with
scattered documentation, and **safe upgrades** for already-scaffolded repositories.

Everything scaffolded into the target repository is editable and version-pinned inside that repo.
Repository artifacts are always written in English; talk to the user in their preferred language
(see `/team-profile`).

## 1. Inspect existing repos first (read-only)
If the target directory already has code or documentation, run the read-only scanner from this skill
directory **before** asking setup questions so you can suggest accurate defaults:

```bash
node scripts/inspect-repo.mjs --target "<repo-path>"
```

It reports detected stacks/frameworks, CI and Docker files, every scattered doc file with suggested
segmentation buckets, oversized source files, hygiene warnings, and a recommended `scaffold.mjs` command.

## 2. Confirm setup inputs (let the user pick what they need)
Ask the user to confirm or adjust only the choices that aren't already clear (suggest defaults from
`inspect-repo.mjs` when working on an existing repo):

| Setting | Flag | Options |
|---|---|---|
| Mode | `--mode` | `new` (greenfield) · `existing` (safe merge with `.template` sidecars + lint ratchet) |
| Project name | `--name` | Human-readable title (replaces `{{PROJECT_NAME}}`) |
| Project type | `--type` | `fullstack` (default) · `backend-api` · `frontend` · `cli-library` |
| Stack preset | `--stack` | `node-ts` · `python` · `go` · `dotnet-next` · `rust` · `custom` (default) |
| Strictness | `--strictness` | `standard` (default) · `lightweight` (omits skills catalog, usability test, lessons log) |
| Optional toggles | flags | `--no-ui` / `--ui` · `--no-docker` / `--docker` · `--no-ci` · `--agents-only` (omit `CLAUDE.md`) · `--spec-file <Name.md>` |

What project types and toggles adapt automatically:
- Non-UI shapes (`backend-api`, `cli-library`, `--no-ui`) omit `.agents/skills/accessibility/`,
  `docs/design/direction.md`, and `docs/usability-test.md`, and replace Sections 9–10 with concise
  stubs so section numbers and `verify-spec-refs.mjs` stay intact.
- `cli-library` adapts Section 6 to a Public Interface & CLI Contract; `--no-docker` adapts Section 5
  to non-Docker packaging and configuration.
- `--stack` tailors Section 4.1, `AGENTS.md`, `scripts/gate.mjs`, `.github/workflows/ci.yml`, and
  `.editorconfig` to the chosen ecosystem.
- Records the chosen profile in `.project-spec.json` so future `upgrade.mjs` runs preserve it.

## 3. Run the scaffolder
From this skill directory, preview with `--dry-run` first on existing repositories, then apply
(humans running directly in a terminal can also use `node scripts/scaffold.mjs --interactive`):

```bash
# Preview (recommended for existing repos)
node scripts/scaffold.mjs --mode <new|existing> --name "<Project Name>" \
  --type <type> --stack <stack> --strictness <standard|lightweight> \
  --target "<repo-path>" --dry-run

# Apply
node scripts/scaffold.mjs --mode <new|existing> --name "<Project Name>" \
  --type <type> --stack <stack> --strictness <standard|lightweight> \
  --target "<repo-path>"
```

- In `existing` mode, pre-existing files (such as `.editorconfig`, `AGENTS.md`, or
  `.github/workflows/ci.yml`) are never overwritten — the scaffolder writes `<file>.template`
  sidecars so you can merge settings cleanly and remove the sidecars.
- When inside a git repo, `docs/prompts/` is automatically added to `.git/info/exclude`.

## 4. Verify the starter gate
In the target repository (run `git init` first if it isn't a git repo yet):

```bash
node scripts/gate.mjs
```

Confirm all five built-in gate steps pass (`verify-spec-refs`, `check-err-runbook`, `check-line-length`,
`check-secrets`, and `tests/tooling/*.test.mjs`) before writing the spec or touching application code.

## 5. Follow the matching workflow

### Path A: New project (on branch `spec/initial`)
1. Help the user draft `docs/brief.md` from `docs/brief-template.md` (**what** and **why**, marking
   unknowns with `?`).
2. Work through Sections 1–17 in order, filling in applicable `<!-- TEMPLATE: … -->` notes and
   deleting completed template comments (Section 17 starts with `0/25` active `ERR-xx` entries out of the box):

| Step | Fills in | User decides |
|---|---|---|
| a. Surface brief ambiguities | Section 15 (open questions) | Answers to open questions |
| b. Overview, defaults, non-goals, glossary | Section 1 | Scope and defaults |
| c. Requirements and use cases (stable IDs) | Section 2 | Priorities and acceptance |
| d. Stack, verified versions, allowlist | Section 4 | Stack and dependencies |
| e. Layout, data flow, infra, config | Sections 3, 5 | Architecture and environments |
| f. API / CLI contract, access, domain, schema | Sections 6, 7 | Rules, boundaries and edge cases |
| g. Design direction, tokens, layout, budget | Section 9, `docs/design/direction.md` | Visual direction (skip if `--no-ui`) |
| h. Testing, phase order, tiers, DoD | Sections 8, 10, 11.2, 12, 13 | Phase plan and release scope |
| i. Decisions, risks, operations & error runbooks | Sections 14, 15, 16, 17 | Sign-off and parity exceptions |

3. Confirm risky **[DECISION]**s (core domain/money, access, security, gate, deployment) have
   authorized approval.
4. Run `node scripts/check-spec-ready.mjs` (or `--report` while drafting) to verify zero leftover
   `<!-- TEMPLATE: ... -->` notes, zero blocking `Open` questions in Section 15, and complete
   Section 2 traceability. Re-run `node scripts/gate.mjs` and commit on `spec/initial`.

### Path B: Existing or messy codebase & scattered docs
Read [`references/messy-codebase.md`](./references/messy-codebase.md) in full and follow it step by
step:
1. **Segment scattered docs first (propose before moving):** turn the `inspect-repo.mjs` doc
   inventory into a triage table assigning every doc to *Extract into `docs/spec/`*, *Keep as active
   guide*, *Keep as brief/requests*, *Archive to `docs/history/`*, or *Delete/deduplicate*. Once
   approved, apply moves deterministically with `scripts/segment-docs.mjs --plan <triage.json>`
   (uses `git mv`, prepends non-normative headers idempotently, and rewrites relative Markdown links).
2. **Write the spec from existing code (`[FOUND]`):** never silently alter behaviour during spec
   writing. Record existing architecture, routes, config, schema, and UI gaps honestly, and log any
   doc-vs-doc or doc-vs-code contradiction in Section 15.
3. **Install safety nets before reorganizing:** run `scripts/check-secrets.mjs` and
   `scripts/audit-check.mjs`, wire real CI with ratchets (`check-line-length.mjs --changed` and
   `lint-check.mjs --init`), and add characterization tests for risky paths.
4. **Organize the codebase in small behaviour-preserving phases:** dead files and duplicate configs
   (Q1) → target folder boundaries and import checks (Q2) → split oversized files and burn down
   ratchet baselines to zero (Q3).

### Path C: Upgrading an already-scaffolded repository
When a newer version of `project-spec` is installed, preview and apply safe tooling updates without
clobbering project specs or customized configs:

```bash
# Dry-run diff (safe default)
node scripts/upgrade.mjs --target "<repo-path>"

# Apply: refreshes drop-in gate scripts, writes .template sidecars for customized skills/configs,
# and leaves SPEC.md and docs/** completely untouched
node scripts/upgrade.mjs --target "<repo-path>" --apply
```

## 6. Day-to-day delivery loop
Start Section 17 (`docs/spec/17-error-runbook.md`) with zero active entries; its commented example does
not count toward the `<= 25` active limit. Before drafting a prompt or editing code, run
`node scripts/check-err-runbook.mjs --files <comma-separated-paths>` and carry every matched `Pre-Task Rule`
into the task prompt. For UI refactors, wrappers, or unification, enforce Section 17.1's **Feature-Parity
Lock** (inventorying all existing controls, modals, shortcuts, tokens, and scroll containers for 1:1
preservation unless a Section 14 `[DECISION]` authorizes removal).

Once the spec lands, run every phase through the same repeatable loop:
1. Brief each part with `.agents/skills/write-task-prompt/` (one phase per branch, recording matched `ERR-xx` IDs).
2. Iterate with the fast loop, run `node scripts/check-err-runbook.mjs --base <ref>` and `node scripts/gate.mjs`,
   and finish with `.agents/skills/phase-pr/` (using `.agents/skills/record-err/` for owner- or test-confirmed fixes,
   and recommending `/learn` to promote cross-repo traps from `docs/lessons.md` into `hzmsalah/ProjectDocs`).
3. Run an independent `.agents/skills/adversarial-review/` (verifying the `ERR-xx` Regression Check matrix row)
   before marking the PR ready.
4. Update the spec map (Sections 0, 2, 3, 15, 17), do owner QA, merge on green CI, and deploy separately
   via Section 16.
5. Offer `/team-profile` if the user hasn't set up their personal language and experience preferences.
