# Project Spec

An agnostic, spec-driven project starter packaged as both a portable **Agent Skill** and a **Plugin** bundle. Use it to scaffold a new repository from a brief or bring an existing codebase under a normative 16-section specification, an executable verification gate, and repeatable review skills.

Works across **Antigravity**, **Claude Code**, **Codex**, **Cursor**, and any Agent Skills-compatible coding agent.

## What's included

| Skill | Invocation | What it does |
|---|---|---|
| `project-spec` | `/project-spec` | Scaffolds a new or existing repo (16-section `SPEC.md`, verification gate scripts, tooling tests, CI starter, and customizable per-project review skills) and guides the architecture or spec-from-code pass. |
| `team-profile` | `/team-profile` | Saves your preferred conversation language, experience level, and risky-decision approval rights to your own personal agent settings (never committed to a project). |

### Scaffolded into your repository
Running `project-spec` copies editable, version-pinned files into your target repository:
- `SPEC.md` + `docs/spec/01-overview.md` … `16-runbook.md` (normative specification)
- `AGENTS.md`, `CLAUDE.md`, `docs/brief-template.md`, `docs/design/direction.md`, `docs/lessons.md`, `docs/usability-test.md`, `docs/skills-catalog.md`
- `scripts/gate.mjs`, `verify-spec-refs.mjs`, `check-line-length.mjs`, `check-secrets.mjs`, `audit-check.mjs`, `audit-exceptions.json` (+ `lint-check.mjs` for existing codebases)
- `tests/tooling/line-length.test.mjs` and `tests/tooling/audit-check.test.mjs`
- `.agents/skills/` (`phase-pr`, `write-task-prompt`, `adversarial-review`, `security-review`, `testing-patterns`, `accessibility`)
- `.github/workflows/ci.yml`, `.editorconfig`, `.gitattributes`

## Install from GitHub

### As a standalone Agent Skill (Antigravity, Claude Code, Codex, Cursor, Copilot)
```bash
npx skills add hzmsalah/ProjectDocs
```
Or install only the scaffolding skill:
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
- **Node.js 20+** and **git** (all scaffolding and verification gate scripts use Node built-ins only, with zero external dependencies).

## Quick start
1. Open your target repository in your coding agent.
2. Run `/project-spec` (or ask: *"Scaffold a new spec-driven project in this repository"* or *"Adopt the specification template in this existing codebase"*).
3. Run `/team-profile` once to set your preferred conversation language and explanation depth.
