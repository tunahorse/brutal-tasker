Done. You’ve got a zero-dependency, no-MCP, “brutal” TypeScript task orchestrator in the canvas (mini-repo with CLI + core).

# Quick start

1. Copy files to a new repo.
2. `npm i` → `npm run build`
3. Initialize store:
   `node dist/cli.js init`
4. Add a couple tasks:
   `node dist/cli.js add "Define public data model"`
   `node dist/cli.js add "Implement storage layer" --dep <id-of-model>`
5. See what’s ready:
   `node dist/cli.js next`
6. Mark progress:
   `node dist/cli.js doing <id>` / `node dist/cli.js done <id>`
7. Detect cycles / view order:
   `node dist/cli.js plan`
8. Parse a PRD markdown into tasks (lines like `- [ ] Task title (deps: id1,id2)`):
   `node dist/cli.js parse PRD.example.md`

# Notes

- Tasks are stored at `.brutal/tasks.json` (created on `init`).
- Stable IDs are 8-char CRC32 of the title; deterministic and short.
- `next` ranks unblocked tasks first, then oldest first.
- `plan` does a real topological sort and errors if there’s a cycle.
- `dep` lets you add/set/remove dependencies without editing JSON by hand.
