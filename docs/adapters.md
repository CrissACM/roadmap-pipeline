# Adapters: profiles, harnesses, models, graph tools

## 1. The profile is the adapter

Everything stack-specific lives in `docs/pipeline/profile.md`, inside a fenced block tagged
`json pipeline-profile`. The protocol reads it and never invents a path or a command.

| Key           | Type     | Used by                                 | Rules                                                                                                                                                     |
| :------------ | :------- | :-------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | string   | humans, CLI                             | Profile identifier.                                                                                                                                       |
| `version`     | string   | CLI                                     | Pipeline version the profile was written for; `check` warns on drift.                                                                                     |
| `moduleRoot`  | string   | planner, implementer, reviewer, auditor | Path pattern of one bounded context. `<module>` is substituted.                                                                                           |
| `layers`      | string[] | planner, reviewer                       | Directories under `moduleRoot` that the plan and review must respect.                                                                                     |
| `sourceRoots` | string[] | optional `pipeline-debt` utility        | Top-level dirs scanned for `shortcut:` markers; must exist on disk.                                                                                       |
| `contracts`   | string   | planner, reviewer, auditor              | Published-language contract path pattern.                                                                                                                 |
| `specs`       | string   | planner, reviewer                       | Living BDD spec path.                                                                                                                                     |
| `gates`       | string[] | planner, reviewer                       | Exact official commands, run verbatim by the reviewer once per card. No `&&`, no comments.                                                                |
| `graph`       | string[] | every role                              | `codebase-memory-mcp`, `codegraph`, or `[]`.                                                                                                              |
| `tiers`       | object   | installer, dispatch                     | `deep`/`fast` defaults plus optional per-role keys (`planner`, `auditor`, `reviewer`, `implementer`, `orchestrator`, `workers`); empty = harness default. |
| `worktrees`   | object   | orchestrator, CLI                       | Optional `{ root, base, branchPrefix }`: one worktree and branch per card. Absent = run in the base tree.                                                 |

`<module>` and `<moduleRoot>` are **substitutions**, not unfilled placeholders. Any other `<…>` is a
placeholder: `bun run roadmap:check` fails until it is replaced.

### Writing one

```bash
# copy the block from the profile you want to start from:
#   node_modules/roadmap-pipeline/profiles/generic.md
# then edit the json block and prove it:
bun run roadmap:check
```

Keep gates fastest-first: the reviewer is the sole official gate runner, executes the list once per card and
stops at the first failure. The implementer only runs focused fast-loop TDD tests for the touched suites; when
those commands differ from `gates`, document them in the profile prose because the planner copies them into the
fragment's verification command. If a suite is conditional, say so in the prose of the profile, not by removing
it from `gates` silently.

## 2. Harnesses

| Harness     | Agents                                                   | Command                                                  | Skill discovery                                            |
| :---------- | :------------------------------------------------------- | :------------------------------------------------------- | :--------------------------------------------------------- |
| OpenCode    | `.opencode/agents/*.md` (or `~/.config/opencode/agents`) | `.opencode/commands/roadmap.md`                          | `.agents/skills/roadmap-pipeline` or the global skills dir |
| Claude Code | `.claude/agents/*.md`                                    | `.claude/commands/roadmap.md`                            | preloaded via the agent frontmatter                        |
| Codex CLI   | `.codex/agents/*.toml`                                   | invoke `$roadmap-pipeline` and follow the modes manually | skill directory on the Codex path                          |

```bash
roadmap-pipeline init --harness opencode     # or claude | codex | auto | all
roadmap-pipeline install --global --harness all   # agents only, no project scaffold
```

`init` is idempotent and backs up previous agents/commands under `<base>/.install-backups/<timestamp>/`.
`--link` symlinks the skill instead of copying it, for developing the skill itself.

Any other harness can use the same four role IDs and prompts through its own subagent/delegation API: map the
role IDs to its agent format, pass model tiers from the profile in the dispatch target (never prompt prose), use
a fresh session for the reviewer and enforce the `access` boundary through harness permissions. The canonical
roles live in `references/roles/*.md`; the installer is only a convenience for the three harnesses above.

With `worktrees` in the profile the card identity is the branch `pipeline/<ID>` across every harness. Harnesses
with a native worktree/session handoff manage the path; OpenCode moves the session (subagents inherit the
directory), while Claude Code and Codex require creating the worktree with `git worktree add` and starting the
session inside it. A role that writes by relative path from anywhere else writes into the wrong tree, so do not
simulate it with `cd`. See `skills/roadmap-pipeline/references/worktrees.md`.

## 3. Model tiers

- `tiers.deep` is the default for the planner and reviewer; `tiers.fast` is the default for the implementer
  and auditor. Optional per-role keys (`planner`, `auditor`, `reviewer`, `implementer`, `implementer_ui`,
  `orchestrator`, `workers`) override those defaults for one role.
- Empty tier = let the harness choose. The installer then writes no `model:` line; nothing is silently
  downgraded to a cheaper model.
- On a free-limit or rate-limit error, re-dispatch the _same role_ with the paid fallback and note it in the
  fragment. Never edit generated agent files by hand: the next install overwrites them.
- Dispatch payloads, role briefs and handoffs run in English end-to-end (paths, signatures and literals
  verbatim). Role prompts keep a static project prefix with no dynamic variables so providers cache it.

Environment overrides (no file edits). Per-role variables override the tier variables:

```bash
OPENCODE_MODEL_DEEP=<provider/model> OPENCODE_MODEL_FAST=<provider/model> \
OPENCODE_MODEL_PLANNER=<provider/model> OPENCODE_MODEL_AUDITOR=<provider/model> \
OPENCODE_MODEL_REVIEWER=<provider/model> OPENCODE_MODEL_IMPLEMENTER=<provider/model> \
  bash .agents/skills/roadmap-pipeline/scripts/install-harnesses.sh --project . --harness opencode
```

## 4. Graph tools

`graph` is optional. When it lists tools and the repo is indexed, roles must use the graph to discover symbols,
callers and blast radius, and may only `read` ranges the graph or docs cite. When it is empty or the repo is not
indexed, roles fall back to bounded `read`/`grep` and say so. `graph=0` in the audit line is valid; a _claimed_
graph that was never queried is not.

## 5. Guards in CI

```yaml
- run: bun run roadmap:check
- run: bun run roadmap:debt --check
```

`roadmap:check` runs the four guards copied by `init`:
fragment budget and annex links, `shortcut:` format, profile integrity, skill budget. `roadmap:debt` is an
optional ledger utility kept for repositories that annotate deliberate limits; it is not a `/roadmap` phase. If
you prefer not to keep copies, `bunx roadmap-pipeline check` runs the same guards from the package.

## 6. Upgrading

```bash
bunx roadmap-pipeline@latest init --force --project .
```

`--force` refreshes the skill and the guards, overwrites the state templates (profile, kanban, README) and
re-runs the installer. Fragments are never touched. Compare `profile.version` with the package version: a
mismatch means the profile was written for another protocol version, and `check` warns instead of failing.

## 7. Adding a built-in profile

1. Add `profiles/<name>.md` with the tagged JSON block and no placeholders.
2. Add it to the list in `bin/cli.ts` (`resolveProfileSource`).
3. Add a case to `tests/profiles.test.ts`.
4. Keep it free of private identifiers: `tests/no-local-coupling.test.ts` only exempts `profiles/bun-nestjs-ddd.md`.
