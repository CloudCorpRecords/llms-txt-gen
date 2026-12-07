# llms-txt-gen

**Every repo now needs an `llms.txt`. Almost nobody has one.** llms-txt-gen generates a spec-shaped `llms.txt` (and an `AGENTS.md`, if you ask) from the README and `package.json` you already have. Zero dependencies, one command, no AI calls, fully deterministic.

```bash
npx -y @reneturcios/llms-txt-gen
```

## Why

Agents read your repo before they recommend it, install it, or write code against it. The [llms.txt convention](https://llmstxt.org) gives them a clean map: what the project is, how to run it, and where the docs live. Writing it by hand is ten minutes you will never spend. This spends ten seconds instead.

## Quickstart

```bash
# generate llms.txt in the current repo
npx -y @reneturcios/llms-txt-gen

# also generate an AGENTS.md starter
npx -y @reneturcios/llms-txt-gen --agents

# preview without writing
npx -y @reneturcios/llms-txt-gen --stdout

# regenerate over an existing file
npx -y @reneturcios/llms-txt-gen --force
```

What goes into the output:

- Project name and one-line description (from `package.json`, falling back to the README)
- Version, repository, homepage and CLI entry points
- The runnable command list, from `package.json` scripts
- README section index
- A docs index: every root and `docs/` markdown file with its title and first-paragraph summary

The generator refuses to overwrite an existing `llms.txt` or `AGENTS.md` unless you pass `--force`. The output is a starting point meant to be committed and edited, not a black box.

## Example

For a package named `demo-lib`, the generated `llms.txt` starts:

```
# demo-lib

> A demo library.

Version: 2.1.0
CLI: demo-lib (run with npx)

## Commands

- `npm run build`: tsc
- `npm run test`: node --test

## Docs

- [Guide](docs/guide.md): How to use the demo library well.
```

## Part of a suite

- [agent-rules-lint](https://www.npmjs.com/package/@reneturcios/agent-rules-lint) — keep the AGENTS.md this tool generates honest: stale paths, duplicated rules, token bloat.
- [env-doctor](https://www.npmjs.com/package/@reneturcios/env-doctor) — audit `.env` against `.env.example` and your code.
- [mcp-token-audit](https://www.npmjs.com/package/@reneturcios/mcp-token-audit) — audit the context-token cost of your MCP server tools.

## License

MIT © Rene Turcios
