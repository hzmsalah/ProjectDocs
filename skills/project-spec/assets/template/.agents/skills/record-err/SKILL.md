---
name: record-err
description: Record confirmed regressions, verify their proof files and graduate automated checks in Section 17.
---

# Record a confirmed regression

Record a fix only after the owner confirms it or an automated regression test proves the failure and its fix.
If the task does not authorize a spec edit, propose the entry in the PR.
Keep guesses, unverified causes and open questions in Section 15. Check for an existing entry before adding one.

## Write the entry

In [Section 17.2](../../../docs/spec/17-error-runbook.md), assign the next sequential `ERR-xx` ID.
Include retired IDs when choosing the next number. Never reuse an ID. Use lowercase tags and this heading form.

```md
#### ERR-xx [tag1] [tag2] — Concise regression title

- **Paths:** `src/feature/**`, `src/shared/adapter.ts`
- **Root Cause:** Describe the exact technical failure mechanism.
- **Pre-Task Rule:** State the constraint to apply before editing matching files.
- **Pre-Submit Check:** Give a concrete negative test or inspection and the expected result.
- **Proof / Gate:** `tests/tooling/err-runbook.test.mjs`
```

Replace the sample paths. Backtick each affected repo-relative POSIX file glob and each actual test or gate
file separately. Avoid `..`, leading slashes, drive letters and backslashes. Proof files must exist on disk
and cannot contain wildcards. Indent wrapped field text. Keep every line within 120 Unicode code points.
Use synthetic data with no live hosts, IP addresses or secrets.

## Keep the ledger focused

Limit Section 17.2 to `<= 25` active entries. When a script in `scripts/gate.mjs` enforces the entire rule,
move it into the Section 17.3 Graduated Gate Ratchets table. Retain its ID, bug class, enforcing step and proof.
Before adding entry 26, automate and graduate an older rule. Verify the gate rejects a failing fixture first.
A retired ID belongs in a table row, never in another level-four heading.

## Verify and share

1. Run `node scripts/check-err-runbook.mjs --files <sample-matching-path>`. Verify that
   [the checker](../../../scripts/check-err-runbook.mjs) prints the intended ID, rule, check and proof.
2. Run `node scripts/check-err-runbook.mjs --max-active 25` and `node scripts/gate.mjs` per Section 11.1.
3. For a confirmed trap that applies across repositories, recommend Antigravity `/learn` and add a
   project-neutral note to `docs/lessons.md` if present. Suggest promotion to `hzmsalah/ProjectDocs`
   (`project-spec`) without copying private project details. Examples include CSS cascade layer scoping,
   streaming UTF-8 with `StringDecoder`, optimistic revision rotation, unprivileged `systemd --user`
   sandboxing and the Feature-Parity Lock.
