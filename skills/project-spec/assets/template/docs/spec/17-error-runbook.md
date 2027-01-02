> [{{PROJECT_NAME}} specification](../../SPEC.md) · Section 17

## 17. Error Runbook & Regression Tripwires

Use [Section 15](15-risks.md) for risks and open evidence and [Section 16](16-runbook.md) for operations.
This ledger pairs confirmed fixes with affected paths. [The checker](../../scripts/check-err-runbook.mjs)
validates the entries and prints the checks that apply to a proposed change or the working diff.

### 17.1 Workflow Bookends & Feature-Parity Lock

1. Before writing a task prompt or editing code, run
   `node scripts/check-err-runbook.mjs --files <comma-separated-paths>`. Use repo-relative file paths.
   Record the matched `ERR-xx` IDs in the prompt and follow their Pre-Task Rules. Recheck scope changes.
2. Gate `0a-err` runs `node scripts/check-err-runbook.mjs` before submission. Include `--base <ref>` to
   cover committed branch changes. Verify every matched Pre-Submit Check and Proof / Gate test.
   Record results under `ERR-xx Tripwires Checked` in `phase-pr` and `ERR-xx` Regression Check in the
   independent review. Record missing evidence explicitly. The checker lists tests without running them.
3. Use [record-err](../../.agents/skills/record-err/SKILL.md) only for owner- or test-confirmed fixes.
   Keep at most 25 active entries. Check with `node scripts/check-err-runbook.mjs --max-active 25`.
   Graduate a rule once a gate script covers it completely. Automate and graduate one before adding entry 26.
   Record transferable lessons in `docs/lessons.md` (when present) and recommend Antigravity `/learn`.
4. **Feature-Parity Lock.** Before refactoring, wrapping or unifying a screen, inventory all controls,
   modals, keyboard shortcuts, theme and surface tokens, and scroll containers. Preserve visual and
   behavioral parity 1:1 unless an explicit Section 14 `[DECISION]` permits removal.

### 17.2 Active Regression Ledger

<!-- Example entry (start with zero active entries; add entries via record-err only after confirming a real fix):
#### ERR-01 [tooling] [paths] — A root-level source file escaped a recursive glob

- **Paths:** `scripts/check-err-runbook.mjs`
- **Root Cause:** The recursive prefix required at least one directory.
- **Pre-Task Rule:** Treat the directory part of `**/` as optional.
- **Pre-Submit Check:** Match `**/app.ts` against both `app.ts` and `nested/app.ts` and exclude `app.tsx`.
- **Proof / Gate:** `tests/tooling/err-runbook.test.mjs`
-->

### 17.3 Graduated Gate Ratchets

Replace fully automated prose entries with a row citing the original ID and enforcing step in Section 11.1.
Keep the ID reserved. Do not move level-four headings here.

| ID | Bug class | Gate and proof |
|---|---|---|
| GRAD-01 | Overlong tracked source lines | `0b` · `scripts/check-line-length.mjs` |
| GRAD-02 | Missing specification references | `0` · `scripts/verify-spec-refs.mjs` |
