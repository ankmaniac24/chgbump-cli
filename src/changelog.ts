import { type ConventionalCommit, formatEntry } from "./conventional.ts";

export const SECTION_ORDER = [
  "feat",
  "fix",
  "perf",
  "refactor",
  "docs",
  "test",
  "build",
  "ci",
  "chore",
  "revert",
];

export const SECTION_TITLES: Record<string, string> = {
  feat: "Features",
  fix: "Fixes",
  perf: "Performance",
  refactor: "Refactors",
  docs: "Documentation",
  test: "Tests",
  build: "Build",
  ci: "CI",
  chore: "Chores",
  revert: "Reverts",
};

export function groupByType(commits: ConventionalCommit[]): Map<string, ConventionalCommit[]> {
  const groups = new Map<string, ConventionalCommit[]>();
  for (const commit of commits) {
    const bucket = groups.get(commit.type);
    if (bucket) {
      bucket.push(commit);
    } else {
      groups.set(commit.type, [commit]);
    }
  }
  return groups;
}

export function renderSection(version: string, date: string, commits: ConventionalCommit[]): string {
  const groups = groupByType(commits);
  const lines: string[] = [`## [${version}] - ${date}`, ""];
  if (commits.length === 0) {
    lines.push("No notable changes.");
    return lines.join("\n");
  }
  for (const type of SECTION_ORDER) {
    const entries = groups.get(type);
    if (!entries || entries.length === 0) {
      continue;
    }
    lines.push(`### ${SECTION_TITLES[type] ?? type}`, "");
    for (const entry of entries) {
      lines.push(formatEntry(entry));
    }
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

export function bumpChangelog(
  source: string,
  version: string,
  date: string,
  commits: ConventionalCommit[],
): string {
  const section = renderSection(version, date, commits);
  const lines = source.split("\n");
  const firstHeading = lines.findIndex((line) => line.startsWith("## "));
  if (firstHeading === -1) {
    return `${source.trimEnd()}\n\n${section}\n`;
  }
  const head = lines.slice(0, firstHeading).join("\n").trimEnd();
  const tail = lines.slice(firstHeading).join("\n").trimEnd();
  return `${head}\n\n${section}\n\n${tail}\n`;
}
