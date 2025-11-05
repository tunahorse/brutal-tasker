# Brutal Tasker

Brutal Tasker is a zero-runtime-dependency TypeScript CLI for sequencing work. It stores tasks locally, keeps IDs deterministic, and stays lean enough to drop into any repo.

## Installation

```bash
npm install
npm run build
```

## Commands

```bash
node dist/cli.js init                           # bootstrap .brutal/tasks.json
node dist/cli.js add "Define public data model" # add a TODO task
node dist/cli.js add "Implement storage layer" --dep <task-id>  # add with deps
node dist/cli.js next                           # show ready vs blocked todos
node dist/cli.js doing <task-id>                # mark as in progress
node dist/cli.js done <task-id>                 # mark as complete
node dist/cli.js dep <task-id> --add <id>       # tweak dependencies
node dist/cli.js plan                           # topo sort + cycle detection
node dist/cli.js parse PRD.example.md           # load tasks from markdown
```

Tasks live in `.brutal/tasks.json`. IDs are deterministic 8-char CRC32 hashes of the title. `next` surfaces unblocked TODOs first; `plan` performs a topological sort and fails fast on cycles.

## Linting

Biome keeps the code tidy:

```bash
npm run lint
```

## Release checklist

1. `npm run build`
2. `npm run lint`
3. Commit and push
