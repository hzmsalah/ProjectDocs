---
name: team-profile
description: >-
  One-time personal setup for developers working in spec-driven projects. Asks
  preferred conversation language, experience level, and risky-decision approval
  rights, then saves a team-profile block to the person's own agent settings
  (never to a project repository). Use when someone runs /team-profile, says
  "set me up", "first time", or wants to update their language or explanation depth.
license: MIT
---

# Team Profile: personal preferences for spec-driven projects

This skill writes only to the person's **own** global agent settings files so their preferences follow
them across every project without committing personal data into any repository. Run the entire
conversation in the language the person used to start it.

## 1. Explain what will happen
In one or two sentences: this takes a minute, asks a few short questions, and updates only their
personal agent settings. Anything written into a repository (code, specs, comments, commits, PRs,
prompts) always stays in English regardless of conversation language.

## 2. Ask the setup questions
Ask these together (use multiple-choice prompts where supported):
1. **Conversation language:** any language they prefer to prompt in, or "reply in whatever language I
   write in" (keeping technical terms, commands, filenames and section numbers in English).
2. **Experience level:** `Intern`, `Junior`, `Mid`, or `Senior` (suggest the lower level if unsure —
   it only adds explanation, never changes quality rules).
3. **Approving risky decisions:** may they approve a **[DECISION]** in risky areas (core domain/money
   rules, access control, security, gate, deployment) on their own?
   - Default to **no** for Intern and Junior (do not offer self-approval to them).
   - Mid and Senior choose **yes** (if authorized by their team lead/owner) or **no**.
4. **Name** (optional): used only to attribute decision approvals in commit messages or PRs.
5. **Coding agents used:** which agent settings files should receive the block (for example:
   Antigravity/Gemini `~/.gemini/GEMINI.md`, Claude Code `~/.claude/CLAUDE.md`, Codex
   `~/.codex/AGENTS.md`, or another personal instructions file).

## 3. Show the block, then write it
Fill in this block in English (read by agents, not committed to repos), show it for confirmation,
and write it once they agree:

```markdown
<!-- team-profile: written by the team-profile skill. Edit it, or run /team-profile again. -->
## How I work (team profile)
- Name: <name, or "not given">.
- Language: <"Reply in <Language>, keeping technical terms, commands, file names and section numbers in English." | "Reply in English." | "Reply in the language I write in.">
  Anything written into a repository (code, comments, specs, commit messages, PR descriptions, task prompts) is in
  English.
- Experience: <Intern | Junior | Mid | Senior>. <adaptation line from the table below>
- Decisions: <"I may approve decisions in risky areas." | "I draft decisions; in risky areas (core rules and money, access, security, gate, deployment) a senior or the owner approves them before they land.">
<!-- /team-profile -->
```

Adaptation line by level:

| Level | Adaptation line |
|---|---|
| Intern | Explain each step and each new term in a sentence. Ask one question at a time, with a suggested default. Say why before anything risky, and check they understood before moving on. |
| Junior | Explain the why briefly, suggest a default for each choice, and point to the section that defines a rule. |
| Mid | Explain only what isn't obvious, ask about real choices, and flag risks. |
| Senior | Be brief and ask only about real decisions. |

Safe file-update rules:
- Read each chosen personal settings file first.
- If it already contains `<!-- team-profile:` … `<!-- /team-profile -->`, replace **only** that block.
- Otherwise append the block to the end of the file, creating the file or parent folder only if missing.
- Never alter any other content in the user's personal settings file.

## 4. Offer a short tour by level
- **Intern or Junior:** in five or six lines, explain the workflow (one normative spec, phased task
  prompts, executable gate, independent review before merge) and the three files to read first in any
  project (`SPEC.md` Section 0, `AGENTS.md`, and `docs/spec/11-workflow.md`). Offer to walk through them.
- **Mid:** point out the three files and what differs from typical repos (the executable gate in
  `scripts/gate.mjs`, independent adversarial reviews, and the Section 14 decision log).
- **Senior:** point to `SPEC.md` and `AGENTS.md` and stop.

## 5. Finish
Tell them the updated settings take effect in their next session, and they can run `/team-profile`
again anytime to adjust them.
