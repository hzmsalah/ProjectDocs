# Project Spec

An agnostic, spec-driven project starter and messy-codebase organizer packaged as both a portable
**Agent Skill** and a **Plugin** bundle. Use it to scaffold a tailored new repository or inspect a
messy existing codebase, segment its scattered docs, and bring it under a normative specification
and executable verification gate.

Works across **Antigravity**, **Claude Code**, **Codex**, **Cursor**, and any Agent Skills-compatible coding agent.

## What's included

| Skill | Invocation | What it does |
|---|---|---|
| `project-spec` | `/project-spec` | Inspects existing repos read-only (`inspect-repo.mjs`), lets you pick project type (`fullstack`, `backend-api`, `frontend`, `cli-library`), stack preset (`node-ts`, `python`, `go`, `dotnet-next`, `rust`, `custom`), strictness, and module toggles (`scaffold.mjs`), segments scattered docs, and guides safe phased codebase organization. |
| `team-profile` | `/team-profile` | Saves your preferred conversation language, experience level, and risky-decision approval rights to your own personal agent settings (never committed to a project). |

### Customizable setup options
- **Project shapes:** `fullstack`, `backend-api`, `frontend`, `cli-library` (non-UI repos skip frontend skills/design docs and keep clean Section 9–10 stubs so spec references never break).
- **Stack presets:** `node-ts`, `python`, `go`, `dotnet-next`, `rust`, `custom` (pre-fills Section 4.1, `AGENTS.md`, and `scripts/gate.mjs`).
- **Toggles:** `--strictness standard|lightweight`, `--no-ui`, `--no-docker`, `--no-ci`, `--agents-only`, `--spec-file <Name.md>`, `--dry-run`.
- **Messy codebase & doc triage:** read-only `inspect-repo.mjs` inventories scattered docs, stacks, oversized source files, duplicate lockfiles, and risky files, paired with `references/messy-codebase.md` for propose-before-moving doc segmentation and ratchet-first phased cleanup.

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
- **Node.js 20+** and **git** (all inspection, scaffolding, and verification gate scripts use Node built-ins only, with zero external dependencies).

## Quick start
1. Open your target repository in your coding agent.
2. Run `/project-spec` (ask to scaffold a new project with your chosen stack/modules, or to inspect and organize an existing messy codebase and its docs).
3. Run `/team-profile` once to set your preferred conversation language and explanation depth.
