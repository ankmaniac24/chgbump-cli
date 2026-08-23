import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

import { applyBody, parseHeader, type ConventionalCommit } from "./conventional.ts";

export interface StreamStats {
  total: number;
  parsed: number;
  skipped: number;
}

export interface StreamResult {
  commits: ConventionalCommit[];
  stats: StreamStats;
}

interface RawRecord {
  hash?: unknown;
  subject?: unknown;
  body?: unknown;
}

export function parseRecord(line: string): ConventionalCommit | null {
  let decoded: unknown;
  try {
    decoded = JSON.parse(line);
  } catch {
    return null;
  }
  if (typeof decoded !== "object" || decoded === null) {
    return null;
  }
  const record = decoded as RawRecord;
  if (typeof record.subject !== "string") {
    return null;
  }
  const header = parseHeader(record.subject);
  if (header === null) {
    return null;
  }
  const hash = typeof record.hash === "string" ? record.hash : "";
  const body = typeof record.body === "string" ? record.body : "";
  return applyBody({ ...header, hash }, body);
}

export async function readCommits(path: string): Promise<StreamResult> {
  const stats: StreamStats = { total: 0, parsed: 0, skipped: 0 };
  const commits: ConventionalCommit[] = [];
  const input = path === "-" ? process.stdin : createReadStream(path, { encoding: "utf8" });
  const lines = createInterface({ input, crlfDelay: Infinity });
  for await (const line of lines) {
    if (line.trim().length === 0) {
      continue;
    }
    stats.total += 1;
    const commit = parseRecord(line);
    if (commit === null) {
      stats.skipped += 1;
      continue;
    }
    stats.parsed += 1;
    commits.push(commit);
  }
  return { commits, stats };
}
