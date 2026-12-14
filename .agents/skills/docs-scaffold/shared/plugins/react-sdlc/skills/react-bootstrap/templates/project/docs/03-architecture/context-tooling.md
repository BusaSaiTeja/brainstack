# Context setup and readiness

Every bootstrap establishes three context tiers. A generated directory is not a ready tier.

| Tier | Artifact | Readiness evidence |
| --- | --- | --- |
| Code Review Graph | `.code-review-graph/graph.db` | Successful build/status, populated SQLite artifact, positive node and file counts |
| Graphify | `graphify-out/graph.json` | Valid nodes/edges, code and Markdown coverage, no failed sources or pending-update marker |
| LLM Wiki | Four files in `llmwiki/` | Nonstub prose, valid local links, and an agent review against current source |

## First setup

Run `npm install` before indexing so the dependency lockfile becomes part of the source fingerprint.
Review [the engineering map](../../llmwiki/index.md) and its architecture, deployment, and conventions files.
Correct their source claims when adopting the starter or selecting new architecture.

```sh
npm run context:setup
npm run bootstrap:check
```

`context:setup` builds both graphs from this project's root and validates all three tiers.
Missing CLIs produce NOT RUN. Failed, invalid, or stale artifacts produce a nonzero exit.
Bootstrap completion requires CONTEXT READY and passing application checks.
Ordinary `npm run check` remains usable for frontend validation in CI and containers.

## Install the required CLIs

Use your team's chosen Python environment and expose its console scripts on PATH.
The integration baseline is code-review-graph 2.3.2 and graphifyy 0.9.64.

```sh
python -m pip install "code-review-graph==2.3.2" "graphifyy==0.9.64"
```

This command installs into the selected Python environment. Select that environment before running it.
The bootstrap does not perform global installation, editor registration, MCP registration, or Git hook installation.
Package references: [Code Review Graph](https://github.com/tirth8205/code-review-graph), [Graphify](https://github.com/Graphify-Labs/graphify).
Revalidate command compatibility when upgrading these packages.

## Maintenance

```sh
npm run context:check
# Review and update llmwiki after changing source or architecture.
npm run context:refresh
```

The check reads existing artifacts and the machine-local `.bootstrap/context-status.json` receipt.
It never invokes build tools; even Code Review Graph's status command can modify SQLite metadata.
The receipt hashes file paths and bytes, so additions, deletions, and equal-size edits invalidate readiness.
Dependencies, outputs, graph caches, private environment files, and local reports are excluded.
The receipt is ignored by Git. Each checkout must establish its own context.

Refresh rebuilds the AST graph to include untracked files without relying on Git history.
Graphify updates AST and Markdown structure with clustering disabled.
This baseline makes no LLM request and does not certify semantic inferences.
If Graphify marks semantic work pending, complete the configured semantic workflow before claiming fresh context.
Never remove that marker simply to obtain a passing check.

LLM Wiki is maintained prose, not an installed service or generated graph export.
Its machine checks cannot prove factual accuracy; the coding agent must compare it with source.
