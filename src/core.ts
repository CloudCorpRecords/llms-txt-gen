import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export interface PackageInfo {
  name: string;
  description: string;
  version?: string;
  bin?: Record<string, string>;
  scripts?: Record<string, string>;
  exports?: unknown;
  repository?: string;
  homepage?: string;
}

export interface DocEntry {
  title: string;
  path: string;
  summary: string;
}

export function readPackageInfo(dir: string): PackageInfo | null {
  const p = join(dir, "package.json");
  if (!existsSync(p)) return null;
  try {
    const raw = JSON.parse(readFileSync(p, "utf8"));
    const repo = typeof raw.repository === "string" ? raw.repository : raw.repository?.url;
    return {
      name: raw.name ?? "project",
      description: raw.description ?? "",
      version: raw.version,
      bin: typeof raw.bin === "object" ? raw.bin : raw.bin ? { [raw.name ?? "cli"]: raw.bin } : undefined,
      scripts: raw.scripts,
      exports: raw.exports,
      repository: repo,
      homepage: raw.homepage,
    };
  } catch {
    return null;
  }
}

/** First non-empty paragraph of a markdown file, tags and links stripped, capped. */
export function firstParagraph(md: string): string {
  const lines = md.split(/\r?\n/);
  const buf: string[] = [];
  let started = false;
  for (const line of lines) {
    const t = line.trim();
    if (!started) {
      if (!t || t.startsWith("#") || t.startsWith("![") || t.startsWith("[!") || t.startsWith("<")) continue;
      started = true;
    }
    if (started) {
      if (!t) break;
      if (t.startsWith("#")) break;
      buf.push(t);
    }
  }
  return buf.join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>]/g, "")
    .slice(0, 240)
    .trim();
}

/** Extract the ## / ### section titles of a markdown document. */
export function sectionTitles(md: string): string[] {
  const titles: string[] = [];
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^#{2,3}\s+(.*)$/);
    if (m) titles.push(m[1].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim());
  }
  return titles;
}

function listMarkdown(dir: string, sub: string): string[] {
  const base = join(dir, sub);
  if (!existsSync(base)) return [];
  const out: string[] = [];
  const walk = (d: string) => {
    for (const entry of readdirSync(d)) {
      if (entry === "node_modules" || entry.startsWith(".")) continue;
      const full = join(d, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry.endsWith(".md")) out.push(relative(dir, full));
    }
  };
  walk(base);
  return out.sort();
}

/** Collect the documents an agent should know about. */
export function collectDocs(dir: string): DocEntry[] {
  const docs: DocEntry[] = [];
  const rootMd = readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "llms.txt");
  for (const f of rootMd.sort()) {
    const text = readFileSync(join(dir, f), "utf8");
    const titleMatch = text.match(/^#\s+(.*)$/m);
    docs.push({
      title: titleMatch ? titleMatch[1].trim() : f.replace(/\.md$/, ""),
      path: f,
      summary: firstParagraph(text),
    });
  }
  for (const rel of listMarkdown(dir, "docs")) {
    const text = readFileSync(join(dir, rel), "utf8");
    const titleMatch = text.match(/^#\s+(.*)$/m);
    docs.push({
      title: titleMatch ? titleMatch[1].trim() : rel,
      path: rel,
      summary: firstParagraph(text),
    });
  }
  return docs;
}

export function generateLlmsTxt(dir: string): string {
  const pkg = readPackageInfo(dir);
  const readmePath = join(dir, "README.md");
  const readme = existsSync(readmePath) ? readFileSync(readmePath, "utf8") : "";
  const title = pkg?.name ?? (readme.match(/^#\s+(.*)$/m)?.[1].trim() ?? "Project");
  const description = pkg?.description || firstParagraph(readme) || "";
  const docs = collectDocs(dir);
  const sections = sectionTitles(readme);

  const out: string[] = [];
  out.push(`# ${title}`);
  out.push("");
  if (description) {
    out.push(`> ${description}`);
    out.push("");
  }
  if (pkg) {
    const facts: string[] = [];
    if (pkg.version) facts.push(`Version: ${pkg.version}`);
    if (pkg.repository) facts.push(`Repository: ${pkg.repository.replace(/^git\+/, "").replace(/\.git$/, "")}`);
    if (pkg.homepage) facts.push(`Homepage: ${pkg.homepage}`);
    if (pkg.bin) facts.push(`CLI: ${Object.keys(pkg.bin).join(", ")} (run with npx)`);
    if (facts.length) {
      out.push(facts.join("\n"));
      out.push("");
    }
    if (pkg.scripts && Object.keys(pkg.scripts).length) {
      out.push("## Commands");
      out.push("");
      for (const [name, cmd] of Object.entries(pkg.scripts)) {
        if (name === "prepublishOnly" || name.startsWith("pre") || name.startsWith("post")) continue;
        out.push(`- \`npm run ${name}\`: ${cmd}`);
      }
      out.push("");
    }
  }
  if (sections.length) {
    out.push("## README sections");
    out.push("");
    for (const s of sections) out.push(`- ${s} (see README.md)`);
    out.push("");
  }
  if (docs.length) {
    out.push("## Docs");
    out.push("");
    for (const d of docs) {
      out.push(`- [${d.title}](${d.path})${d.summary ? `: ${d.summary}` : ""}`);
    }
    out.push("");
  }
  return out.join("\n");
}

export function generateAgentsMd(dir: string): string {
  const pkg = readPackageInfo(dir);
  const name = pkg?.name ?? "this project";
  const out: string[] = [];
  out.push(`# AGENTS.md`);
  out.push("");
  out.push(`Guidance for AI coding agents working in ${name}. Generated by llms-txt-gen; edit freely, this file is yours now.`);
  out.push("");
  if (pkg?.description) {
    out.push(`## What this is`);
    out.push("");
    out.push(pkg.description);
    out.push("");
  }
  if (pkg?.scripts && Object.keys(pkg.scripts).length) {
    out.push("## Commands");
    out.push("");
    for (const [script, cmd] of Object.entries(pkg.scripts)) {
      out.push(`- \`npm run ${script}\` — ${cmd}`);
    }
    out.push("");
    out.push("Run the build and the test suite before proposing a change is complete.");
    out.push("");
  }
  out.push("## Conventions");
  out.push("");
  out.push("- Match the style of the surrounding code; do not reformat unrelated files.");
  out.push("- Keep changes scoped to the task. Do not rename public APIs without being asked.");
  out.push("- Add or update tests when behavior changes.");
  out.push("");
  return out.join("\n");
}
