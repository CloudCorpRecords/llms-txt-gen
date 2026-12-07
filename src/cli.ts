#!/usr/bin/env node
import { existsSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { generateAgentsMd, generateLlmsTxt } from "./core.js";

const VERSION = "1.0.0";

function usage(): string {
  return [
    `llms-txt-gen ${VERSION}`,
    "",
    "Generate llms.txt (and optionally AGENTS.md) for a repo from its README and package.json.",
    "",
    "Usage:",
    "  llms-txt-gen [dir] [--agents] [--force] [--stdout]",
    "",
    "Options:",
    "  --agents   Also generate AGENTS.md.",
    "  --stdout   Print llms.txt to stdout instead of writing the file.",
    "  --force    Overwrite an existing llms.txt or AGENTS.md.",
    "  --version  Print the version.",
    "  --help     Print this help.",
    "",
    "Exit codes: 0 = done, 1 = refused to overwrite, 2 = usage error.",
  ].join("\n");
}

function main(argv: string[]): number {
  const args = argv.slice(2);
  if (args.includes("--version") || args.includes("-v")) {
    console.log(VERSION);
    return 0;
  }
  if (args.includes("--help") || args.includes("-h")) {
    console.log(usage());
    return 0;
  }
  const positional = args.filter((a) => !a.startsWith("-"));
  if (positional.length > 1) {
    console.error(usage());
    return 2;
  }
  const dir = resolve(positional[0] ?? ".");
  const force = args.includes("--force");
  const llms = generateLlmsTxt(dir);

  if (args.includes("--stdout")) {
    console.log(llms);
  } else {
    const target = join(dir, "llms.txt");
    if (existsSync(target) && !force) {
      console.error(`llms.txt already exists at ${target}. Re-run with --force to overwrite.`);
      return 1;
    }
    writeFileSync(target, llms);
    console.log(`wrote ${target}`);
  }

  if (args.includes("--agents")) {
    const target = join(dir, "AGENTS.md");
    if (existsSync(target) && !force) {
      console.error(`AGENTS.md already exists at ${target}. Re-run with --force to overwrite.`);
      return 1;
    }
    writeFileSync(target, generateAgentsMd(dir));
    console.log(`wrote ${target}`);
  }
  return 0;
}

process.exit(main(process.argv));
