# Project Spec

An agnostic, spec-driven project starter and messy-codebase organizer packaged as both a portable
**Agent Skill** and a **Plugin** bundle. Use it to scaffold a tailored new repository or inspect a
messy existing codebase, segment its scattered docs, and bring it under a normative specification
and executable verification gate.

Works across **Antigravity**, **Claude Code**, **Codex**, **Cursor**, and any Agent Skills-compatible coding agent.

## What's included

| Skill | Invocation | What it does |
|---|---|---|
| `project-spec` | `/project-spec` | Inspects existing repos read-only (`inspect-repo.mjs`), scaffolds tailored 17-section repos via CLI flags or `--interactive` wizard (`scaffold.mjs`), enforces path-filtered `ERR-xx` regression tripwires & UI Feature-Parity Locks (`check-err-runbook.mjs` + `record-err`), segments scattered docs with link rewriting (`segment-docs.mjs`), checks spec readiness (`check-spec-ready.mjs`), and safely upgrades tooling (`upgrade.mjs`). |
| `team-profile` | `/team-profile` | Saves your preferred conversation language, experience level, and risky-decision approval rights to your own personal agent settings (never committed to a project). |

### Customizable setup options
- **Project shapes:** `fullstack`, `backend-api`, `frontend`, `cli-library` (non-UI repos omit frontend skills/design docs and keep clean Section 9–10 stubs so spec references stay valid).
- **Stack presets:** `node-ts`, `python`, `go`, `dotnet-next`, `rust`, `custom` (tailors Section 4.1, `AGENTS.md`, `scripts/gate.mjs`, `.github/workflows/ci.yml`, and `.editorconfig`).
- **Toggles & modes:** `--interactive` (numbered prompts for humans), `--strictness standard|lightweight`, `--no-ui`, `--no-docker`, `--no-ci`, `--agents-only`, `--spec-file <Name.md>`, `--dry-run`.
- **Messy codebase & doc triage:** read-only `inspect-repo.mjs` → approve triage table → `segment-docs.mjs` (`git mv`, idempotent `History/Guide, not specification.` headers, automatic relative link rewriting) → ratchet-first cleanup ([`messy-codebase.md`](./skills/project-spec/references/messy-codebase.md)).
- **Path-filtered `ERR-xx` Error Runbook & Feature-Parity Lock:** `docs/spec/17-error-runbook.md` + `node scripts/check-err-runbook.mjs` pairs confirmed bugfixes with repo-relative path globs and real on-disk proof tests (`<= 25` active entries, graduating automated checks into Section 17.3), surfacing only diff-matched `Pre-Task Rules` and `Pre-Submit Checks` before coding and before PR review.
- **Spec readiness & safe upgrades:** `node scripts/check-spec-ready.mjs` checks remaining template placeholders and blocking open questions before Phase 1; `upgrade.mjs` refreshes generic gate scripts (and adds Section 17 + `record-err` to older 16-section repos) while preserving project specs and customized configs.

## Use Cases

See **[USE-CASES.md](./USE-CASES.md)** for full step-by-step transcripts of both workflows:
1. **[New Python Backend API (no UI)](./USE-CASES.md#use-case-1-starting-a-new-backend-api-python-no-ui):** scaffolds a lean `backend-api` with Python CI/EditorConfig presets, runs `gate.mjs` and `check-spec-ready.mjs`, and later pulls upstream script fixes via `upgrade.mjs`.
2. **[Messy Existing Fullstack Repo & Scattered Docs](./USE-CASES.md#use-case-2-taming-a-messy-existing-fullstack-repo--scattered-docs):** inspects a legacy React + Express repo read-only, moves and tags scattered docs with `segment-docs.mjs`, preserves existing configs via `.template` sidecars, and organizes the codebase in ratchet-first phases.

## Install from GitHub

### As a standalone Agent Skill (Antigravity, Claude Code, Codex, Cursor, Copilot)
```bash
npx skills add hzmsalah/ProjectDocs
```
Or install only the scaffolding and organization skill:
```bash
npx skills add hzmsalah/ProjectDocs --skill project-spec
```

### As an Antigravity Plugin
```bash
agy plugin install https://github.com/hzmsalah/ProjectDocs
```

### As a Claude Code Plugin
Install from the repository URL via Claude Code's plugin manager (reads `.claude-plugin/plugin.json` and loads `skills/` automatically).

## Prerequisites
- **Node.js 20+** and **git** (all inspection, scaffolding, segmentation, readiness, upgrade, and gate scripts use Node built-ins only, with zero external dependencies).

## Quick start
1. Open your target repository in your coding agent (or run `node skills/project-spec/scripts/scaffold.mjs --interactive` directly in a terminal).
2. Run `/project-spec` to scaffold a tailored new project, organize a messy codebase, or safely upgrade an already-scaffolded repo.
3. Run `/team-profile` once to set your preferred conversation language and explanation depth.

## License
MIT — see [LICENSE](./LICENSE).
