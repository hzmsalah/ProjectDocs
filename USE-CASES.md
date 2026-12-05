# Use Cases

Two end-to-end walkthroughs showing how `project-spec` adapts to a clean greenfield service and to a
messy existing repository with scattered documentation.

---

## Use Case 1: Starting a new Backend API (Python, no UI)

**Situation:** You are starting an internal billing API (`Invoice Service`) in Python with PostgreSQL
and Docker, and you want a normative spec, CI starter, and automated verification gate without any
frontend, CSS, or accessibility boilerplate.

### 1. Ask your agent (or run the interactive wizard)
In chat:
> `/project-spec` — Scaffold a new Python backend API called "Invoice Service" with Docker and CI, no frontend UI.

Or run directly in a terminal with numbered prompts:
```bash
node scripts/scaffold.mjs --interactive --target ./invoice-service
```

The agent (or wizard) runs:
```bash
node scripts/scaffold.mjs \
  --mode new \
  --name "Invoice Service" \
  --type backend-api \
  --stack python \
  --target ./invoice-service
```

### 2. What gets created (and what is intentionally omitted)
- **Included & tailored to Python:**
  - `SPEC.md` + `docs/spec/01-overview.md` … `16-runbook.md` (Sections 9–10 are concise *"Not Applicable"* stubs so section numbers and cross-references never break).
  - `docs/spec/04-technology.md` pre-populated with Python (`uv.lock`, `pytest`, `ruff`, `mypy`).
  - `AGENTS.md`, `scripts/gate.mjs`, `.github/workflows/ci.yml`, and `.editorconfig` tailored to Python (4-space `.py`, 2-space YAML/JSON, `ruff`/`mypy`/`pytest`/`pip-audit` commands ready to enable).
  - `scripts/verify-spec-refs.mjs`, `check-line-length.mjs`, `check-secrets.mjs`, `check-spec-ready.mjs`, `audit-check.mjs`, and `tests/tooling/`.
  - `.agents/skills/` (`phase-pr`, `write-task-prompt`, `adversarial-review`, `security-review`, `testing-patterns`).
  - `.project-spec.json` recording the chosen profile and template version (`1.2.0`).
- **Omitted cleanly:** `.agents/skills/accessibility/`, `docs/design/direction.md`, `docs/usability-test.md`, and `scripts/lint-check.mjs` (not needed for a greenfield backend API).

### 3. Verify the starter gate, architect the spec, and check readiness
```bash
cd ./invoice-service
git init && git add .
node scripts/gate.mjs
```
All 4 built-in gate steps pass immediately. Next, work through Sections 1–16 with your agent on a
`spec/initial` branch. Before starting Phase 1, run the readiness gate:
```bash
node scripts/check-spec-ready.mjs
```
It reports any remaining `<!-- TEMPLATE: ... -->` comments, open `Q-xx` questions in Section 15, or
unmapped traceability rows in Section 2 until the spec is genuinely ready to build.

### 4. Pulling upstream tooling fixes months later
When a newer version of `project-spec` ships (for example a hardened `audit-check.mjs`), preview
and apply updates without touching your specification or customized configs:
```bash
# Preview what changed
node scripts/upgrade.mjs --target ./invoice-service

# Apply safe updates (refreshes pure tooling; writes .template sidecars for customized skills/configs;
# leaves SPEC.md and docs/** completely untouched)
node scripts/upgrade.mjs --target ./invoice-service --apply
```

---

## Use Case 2: Taming a messy existing fullstack repo & scattered docs

**Situation:** You inherit a 2-year-old React + Express + TypeScript repository (`Portal App`) with:
- 9 scattered Markdown files (`HANDOFF-2026-09.md`, `API-NOTES.md`, `DEPLOY.md`, `OLD-PLAN.md`, etc.)
- Two conflicting lockfiles (`package-lock.json` and `yarn.lock`)
- A tracked `.env` file and a 650-line god component (`src/Dashboard.tsx`)
- Existing `.editorconfig` and `.github/workflows/ci.yml` that must not be overwritten

### 1. Inspect the repository first (strictly read-only)
In chat:
> `/project-spec` — Inspect this repository, help me organize the scattered docs, and adopt the verification gate without breaking anything.

The agent runs:
```bash
node scripts/inspect-repo.mjs --target ./portal-app
```

Sample output:
```text
# Repository inspection: portal-app
- Detected stacks: node, typescript
- Frameworks: Express, React
- Existing CI: .github/workflows/ci.yml

## Suggested scaffold command
node scripts/scaffold.mjs --mode existing --name "portal-app" --type fullstack --stack node-ts --target "./portal-app" --dry-run

## Documentation inventory (9 file(s))
| Path                | Lines | Modified   | Suggested bucket  | First headings             |
| API-NOTES.md        |   142 | 2026-06-12 | extract-to-spec   | API Endpoints / Auth       |
| DEPLOY.md           |    88 | 2026-09-03 | operational-guide | Production Deployment      |
| HANDOFF-2026-09.md  |   210 | 2026-09-18 | archive-history   | September Handoff          |
| OLD-PLAN.md         |    95 | 2025-11-04 | archive-history   | Q4 Rewrite Ideas           |

## Large source files (>= 400 lines)
- src/Dashboard.tsx: 654 lines

## Hygiene warnings
- Potential secret/database files present: .env
- Multiple JS lockfiles found: package-lock.json, yarn.lock
```

### 2. Approve the doc-segmentation plan and apply it deterministically
Before moving anything, the agent proposes a 5-bucket triage table (`extract-to-spec`,
`operational-guide`, `brief-background`, `archive-history`, `delete`). Once you approve, save the
moves to `triage.json` and preview with `--dry-run`:

```json
[
  { "from": "HANDOFF-2026-09.md", "to": "docs/history/handoff-2026-09.md", "kind": "history" },
  { "from": "OLD-PLAN.md", "to": "docs/history/old-plan.md", "kind": "history" },
  { "from": "DEPLOY.md", "to": "docs/deploy.md", "kind": "guide" },
  { "from": "API-NOTES.md", "to": "docs/history/api-notes.md", "kind": "history", "supersededBy": "docs/spec/06-api.md" }
]
```

```bash
node scripts/segment-docs.mjs --target ./portal-app --plan triage.json --dry-run
node scripts/segment-docs.mjs --target ./portal-app --plan triage.json
```

`segment-docs.mjs` automatically:
- Uses `git mv` for tracked files (preserving full git blame and history).
- Prepends `History, not specification.` (plus the `Superseded by` link) or `> Guide, not specification...` idempotently.
- Rewrites relative Markdown links across the entire repository so nothing breaks.

### 3. Scaffold safely in `existing` mode and install ratchets
```bash
node scripts/scaffold.mjs --mode existing --name "Portal App" --type fullstack --stack node-ts --target ./portal-app
```
- Existing `.editorconfig` and `.github/workflows/ci.yml` stay untouched; `.editorconfig.template` and `.github/workflows/ci.yml.template` are created beside them for clean manual merging.
- `scripts/lint-check.mjs` is included automatically in `existing` mode.
- Remove the tracked `.env` (and rotate exposed credentials!), record active behaviour from the code as `[FOUND]` in `docs/spec/`, log any doc-vs-code contradictions as `Q-xx` in Section 15, and wire ratchets:
  - `node scripts/check-line-length.mjs --changed` (blocks new long lines without forcing a massive rewrap)
  - `node scripts/lint-check.mjs --init` (freezes current per-file lint counts so they only go down)

### 4. Clean up the codebase in safe, behaviour-preserving phases
Instead of a risky rewrite, follow [`skills/project-spec/references/messy-codebase.md`](./skills/project-spec/references/messy-codebase.md):
- **Phase Q1:** Add characterization tests for auth/billing, remove `yarn.lock`, consolidate configs.
- **Phase Q2:** Define target module layers in Section 3 / 3.1, add an import-boundary test, and reorganize folders one slice at a time via `git mv`.
- **Phase Q3:** Split `src/Dashboard.tsx` (654 lines) into focused units, burn `lint-baseline.json` down to zero, and switch CI from ratchets to full checks.
