import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { firstParagraph, generateAgentsMd, generateLlmsTxt, sectionTitles } from "../src/core.js";

function fixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "llms-txt-gen-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

test("firstParagraph skips headings and images", () => {
  const md = "# Title\n\n![badge](x.svg)\n\nThe real first paragraph.\n\nSecond paragraph.\n";
  assert.equal(firstParagraph(md), "The real first paragraph.");
});

test("sectionTitles extracts level 2 and 3 headings", () => {
  assert.deepEqual(sectionTitles("# A\n## Install\n### Linux\ntext\n## Usage\n"), ["Install", "Linux", "Usage"]);
});

test("generateLlmsTxt includes name, description and docs", () => {
  const dir = fixture({
    "package.json": JSON.stringify({ name: "demo-lib", version: "2.1.0", description: "A demo library.", scripts: { build: "tsc", test: "node --test" }, bin: { "demo-lib": "dist/cli.js" } }),
    "README.md": "# demo-lib\n\nA demo library.\n\n## Install\n\nnpm i demo-lib\n",
    "docs/guide.md": "# Guide\n\nHow to use the demo library well.\n",
  });
  const out = generateLlmsTxt(dir);
  assert.ok(out.startsWith("# demo-lib"));
  assert.ok(out.includes("> A demo library."));
  assert.ok(out.includes("Version: 2.1.0"));
  assert.ok(out.includes("[Guide](docs/guide.md)"));
  assert.ok(out.includes("npm run build"));
});

test("generateLlmsTxt works without package.json", () => {
  const dir = fixture({ "README.md": "# Plain Repo\n\nJust some project.\n" });
  const out = generateLlmsTxt(dir);
  assert.ok(out.startsWith("# Plain Repo"));
});

test("generateAgentsMd lists commands", () => {
  const dir = fixture({
    "package.json": JSON.stringify({ name: "demo-lib", description: "A demo library.", scripts: { test: "node --test" } }),
  });
  const out = generateAgentsMd(dir);
  assert.ok(out.includes("# AGENTS.md"));
  assert.ok(out.includes("npm run test"));
});
