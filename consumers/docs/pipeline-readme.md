# Roadmap Pipeline — on-disk state

Operational state for the autonomous pipeline. The normative protocol lives in the installed skill
(`.agents/skills/roadmap-pipeline/references/pipeline-protocol.md`); this directory only holds state.

```text
docs/pipeline/
├── profile.md             # this workspace's paths, gates, graph tools and model tiers
├── kanban.md              # index (mirror of in-progress/blocked + counters)
├── kanban/<prefix>.md     # one board per workstream (ORD → kanban/ord.md)
├── plans/<ID>-grill.md    # optional long decision log linked from a card
├── inception.md           # greenfield only: intent, context map, ADR index, Bootstrap Gate
└── fragments/<ID>.md      # intent, plan, execution, review and closure of each card
    └── <ID>/              # annexes: plan-payloads.md, iterations/<n>.md, full-<date>.md
```

## Start here

1. Fill `profile.md`: remove every `<placeholder>`, list the real gate commands.
2. `/roadmap init` (greenfield only, protocol Phase 0i): interview, event storming, ADRs, spec + contract seed,
   walking skeleton, then the profile is filled and the gates are green. Ends on the Bootstrap Gate.
3. `/roadmap grill <ID | description>`: deep intent/decision interview that records Intent + Resolved decisions as a card.
4. `/roadmap audit <flow...>`: discovers findings and creates IDs + boards (the brownfield entry point).
5. `/roadmap next <ID>`: plan → Plan Gate (7 criteria) → focused TDD implementation → fresh reviewer runs the official gates → two-commit close.
6. `/roadmap status`: reads index + active board + `git status` + `git worktree list`, writes nothing.

With `worktrees` in the profile, the card runs in its own worktree on branch `pipeline/<ID>` and the close merges
it (or opens a PR) into `base`. Locate it by branch in `git worktree list`, never by a fixed path.

## Annex rules (§6.D)

| Annex               | Content                                                 |
| :------------------ | :------------------------------------------------------ |
| `plan-payloads.md`  | literal content and code blocks >20 lines from the plan |
| `iterations/<n>.md` | closed narrative + verbatim output of iteration n       |
| `full-<date>.md`    | previous fragment, byte-identical, before rewriting it  |
| `README.md`         | annex index + sha256 of the archived original           |

## Guards

- `bun run roadmap:check` — fragment budget (≤300 lines), annex links, `shortcut:` convention and the
  skill's own budget (`scripts/pipeline-skill-budget.test.ts`).
- `bun run roadmap:debt` — optional shortcut ledger; `--check` fails on a malformed marker.
- `bunx roadmap-pipeline check` — the same guards, run from the package without local copies.
