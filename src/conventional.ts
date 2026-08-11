export interface ConventionalCommit {
  hash: string;
  type: string;
  scope: string | null;
  subject: string;
  breaking: boolean;
}

export const KNOWN_TYPES = [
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
] as const;

export type KnownType = (typeof KNOWN_TYPES)[number];

const HEADER = /^([a-z]+)(?:\(([^)]+)\))?(!)?:\s+(.+)$/;
const BREAKING_TRAILER = /(^|\n)BREAKING[ -]CHANGE:/;

export function parseHeader(line: string): ConventionalCommit | null {
  const trimmed = line.trim();
  if (trimmed.length === 0 || trimmed.startsWith("#")) {
    return null;
  }
  const match = HEADER.exec(trimmed);
  if (!match) {
    return null;
  }
  const [, type, scope, bang, subject] = match;
  if (!(KNOWN_TYPES as readonly string[]).includes(type)) {
    return null;
  }
  return {
    hash: "",
    type,
    scope: scope ?? null,
    subject: subject.trim(),
    breaking: bang === "!",
  };
}

export function isBreakingBody(body: string): boolean {
  return BREAKING_TRAILER.test(body);
}

export function applyBody(commit: ConventionalCommit, body: string): ConventionalCommit {
  if (!isBreakingBody(body)) {
    return commit;
  }
  return { ...commit, breaking: true };
}

export function formatEntry(commit: ConventionalCommit): string {
  const scope = commit.scope === null ? "" : `**${commit.scope}:** `;
  const short = commit.hash.slice(0, 7);
  const suffix = short.length > 0 ? ` (${short})` : "";
  return `- ${scope}${commit.subject}${suffix}`;
}
