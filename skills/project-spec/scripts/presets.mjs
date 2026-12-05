// Stack presets and concise section stubs used by scaffold.mjs when tailoring a repository
// to a chosen project type (--type), stack (--stack), and optional feature toggles.

export const validTypes = ["fullstack", "backend-api", "frontend", "cli-library"];
export const validStacks = ["custom", "node-ts", "python", "go", "dotnet-next", "rust"];
export const validStrictness = ["standard", "lightweight"];

export const stackPresets = {
  "node-ts": {
    label: "TypeScript / Node.js",
    versionsTable: [
      "| Node.js | | Active LTS runtime |",
      "| TypeScript | | Strict mode (`strict: true`) |",
      "| Package manager | | Lockfile committed (`npm` / `pnpm`) |",
      "| Test runner | | `vitest run` or `node --test` |",
      "| Linter / formatter | | Typed lint rules for unhandled promises |",
    ].join("\n"),
    setup: "npm ci",
    fastLoop: [
      "npm run typecheck",
      "npm test -- <path-or-name>",
    ].join("\n"),
    gateLines: [
      "# npm run typecheck",
      "# npm run lint",
      "# npm test",
      "# npm run build",
      "# node scripts/audit-check.mjs npm .",
    ].join("\n"),
    gateSteps: [
      '  // ["1. Typecheck", "npm run typecheck"],',
      '  // ["2. Lint", "npm run lint"],',
      '  // ["3. Tests", "npm test"],',
      '  // ["4. Build", "npm run build"],',
      '  // ["5. Dependency audit", "node scripts/audit-check.mjs npm ."],',
    ].join("\n"),
  },
  python: {
    label: "Python",
    versionsTable: [
      "| Python | | Supported stable 3.x line |",
      "| Dependency lock | | `uv.lock` or `poetry.lock` committed |",
      "| Test runner | | `pytest` |",
      "| Linter / formatter | | `ruff check` and `ruff format --check` |",
      "| Type checker | | `mypy` or `pyright` |",
    ].join("\n"),
    setup: "uv sync --frozen",
    fastLoop: [
      "pytest tests/<path-or-name>.py",
      "ruff check .",
    ].join("\n"),
    gateLines: [
      "# ruff check .",
      "# ruff format --check .",
      "# mypy src",
      "# pytest",
    ].join("\n"),
    gateSteps: [
      '  // ["1. Lint", "ruff check ."],',
      '  // ["2. Format", "ruff format --check ."],',
      '  // ["3. Typecheck", "mypy src"],',
      '  // ["4. Tests", "pytest"],',
    ].join("\n"),
  },
  go: {
    label: "Go",
    versionsTable: [
      "| Go | | Current stable Go toolchain in `go.mod` |",
      "| Linter | | `go vet` and `golangci-lint` |",
      "| Testing | | `go test -race ./...` |",
    ].join("\n"),
    setup: "go mod download",
    fastLoop: [
      "go test -race ./path/to/pkg/...",
      "go vet ./...",
    ].join("\n"),
    gateLines: [
      "# go vet ./...",
      "# go test -race ./...",
      "# go build ./...",
    ].join("\n"),
    gateSteps: [
      '  // ["1. Vet", "go vet ./..."],',
      '  // ["2. Tests", "go test -race ./..."],',
      '  // ["3. Build", "go build ./..."],',
    ].join("\n"),
  },
  rust: {
    label: "Rust",
    versionsTable: [
      "| Rust toolchain | | Pinned in `rust-toolchain.toml` |",
      "| Formatter / linter | | `cargo fmt --check` and `cargo clippy -- -D warnings` |",
      "| Testing | | `cargo test` |",
    ].join("\n"),
    setup: "cargo fetch --locked",
    fastLoop: [
      "cargo test <test_name>",
      "cargo clippy --all-targets -- -D warnings",
    ].join("\n"),
    gateLines: [
      "# cargo fmt --all -- --check",
      "# cargo clippy --all-targets -- -D warnings",
      "# cargo test --locked",
    ].join("\n"),
    gateSteps: [
      '  // ["1. Format", "cargo fmt --all -- --check"],',
      '  // ["2. Clippy", "cargo clippy --all-targets -- -D warnings"],',
      '  // ["3. Tests", "cargo test --locked"],',
    ].join("\n"),
  },
  "dotnet-next": {
    label: ".NET + Next.js",
    versionsTable: null, // Uses the template's default Section 4.1 table.
    setup: null,
    fastLoop: null,
    gateLines: null,
    gateSteps: null,
  },
  custom: {
    label: "Custom",
    versionsTable: [
      "| Runtime / Language | | <!-- TEMPLATE: verified stable version --> |",
      "| Build & Test | | <!-- TEMPLATE: build, unit and integration test runner --> |",
      "| Linter / Formatter | | <!-- TEMPLATE: formatter verify mode and linter --> |",
    ].join("\n"),
    setup: "# Add offline-safe dependency restore commands here",
    fastLoop: "# Add fast narrow build/test commands here",
    gateLines: "# Add your project's build, lint, test and audit commands in order",
    gateSteps: '  // ["1. Project checks", "<replace with build/test command>"],',
  },
};

export function nonUiFrontendStub(projectName, specFile) {
  return `> [${projectName} specification](../../${specFile}) · Section 9. Section numbers are global.

## 9. Frontend Standards (Not Applicable)

This repository was scaffolded without a user interface (\`--no-ui\` or non-UI project type).
Keep these numbered headings stable so cross-section references stay valid; expand this section
only if a UI is added later.

### 9.0 Rendering Model
Not applicable.

### 9.1 Design Tokens: Colour, Type & Spacing
Not applicable.

### 9.2 Styling Rules
Not applicable.

### 9.3 Language, URLs & Theme
Not applicable.

### 9.4 Layout & Components
Not applicable.

### 9.5 SEO Specification
Not applicable.

### 9.6 Performance Budget
Not applicable (for backend/CLI latency and memory budgets, specify them in Sections 2.2 and 13).
`;
}

export function nonUiFrontendTestingStub(projectName, specFile) {
  return `> [${projectName} specification](../../${specFile}) · Section 10. Section numbers are global.

## 10. Frontend Testing (Not Applicable)

This repository has no frontend UI. Expand this section only if a UI is added later.

### 10.1 Required Scenarios
Not applicable.
`;
}

export function noDockerInfraStub(projectName, specFile) {
  return `> [${projectName} specification](../../${specFile}) · Section 5. Section numbers are global.

## 5. Infrastructure, Packaging & Environments

This project runs without Docker Compose (\`--no-docker\`). Document local setup, packaging, and
runtime boundaries here.

### Single-Command Local Setup
<!-- TEMPLATE: exact install and run commands from a fresh clone with placeholder config. -->

### 5.1 Configuration Reference
Every setting in one place. The section in the last column defines what the setting does; a pull
request that adds or changes a setting updates this table (Section 11.5, CQ-12).

**Runtime settings stay out of build inputs [DECISION] (D-30):** build scripts accept only
compile-time public values, never runtime secrets or environment-specific settings.

| Name | Default | Used by | Effect | Section |
|---|---|---|---|---|
| | | | | |

### 5.2 Environments & Data Modes

| | Development | Testing | Production |
|---|---|---|---|
| Used for | Local work | Automated tests | Live release |
| External calls | | Never | |
| Placeholder secrets | Allowed | Allowed | Refused at startup |

**Development listens on loopback [DECISION] (D-26):** any local server binds to \`127.0.0.1\`
by default unless another host is chosen explicitly with a flag.
`;
}

export function cliInterfaceStub(projectName, specFile) {
  return `> [${projectName} specification](../../${specFile}) · Section 6. Section numbers are global.

## 6. Public Interface & CLI Contract

**Security baseline [DECISION] (D-29):** validate every external input, flag, environment variable
and file path at the boundary; never execute untrusted shell input or log secrets.

### 6.1 Commands & Exports
<!-- TEMPLATE: one row per CLI command, flag or export. Keep current (Section 11.5, CQ-12). -->

| Command / Export | Inputs | Behaviour | Exit / Return | Failure Modes |
|---|---|---|---|---|
| | | | | |

### 6.2 Access & Permissions **[DECISION]**
<!-- TEMPLATE: filesystem, network, token or OS permission boundaries required by this tool. -->

### 6.3 Error & Exit Code Contract **[DECISION]**
Failures return stable machine-readable codes and clear stderr diagnostics (for example exit
\`0\` success, \`1\` runtime failure, \`2\` invalid usage).

| Code | Meaning |
|---|---|
| | |
`;
}
