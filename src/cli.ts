#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";

import { bumpChangelog } from "./changelog.ts";
import { readCommits } from "./jsonl.ts";

export class UsageError extends Error {}

export interface Options {
  changelog: string;
  since: string;
  version: string | null;
  date: string;
  dryRun: boolean;
}

export const USAGE =
  "usage: chgbump CHANGELOG.md --since <tag> [--version <label>] [--date <YYYY-MM-DD>] [--dry-run]";

function requireValue(argv: string[], index: number, flag: string): string {
  const value = argv[index];
  if (value === undefined || value.startsWith("--")) {
    throw new UsageError(`${flag} needs a value`);
  }
  return value;
}

export function parseArgs(argv: string[]): Options {
  const options: Options = {
    changelog: "",
    since: "",
    version: null,
    date: new Date().toISOString().slice(0, 10),
    dryRun: false,
  };
  const positional: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--since") {
      options.since = requireValue(argv, index + 1, "--since");
      index += 1;
    } else if (arg === "--version") {
      options.version = requireValue(argv, index + 1, "--version");
      index += 1;
    } else if (arg === "--date") {
      options.date = requireValue(argv, index + 1, "--date");
      index += 1;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg.startsWith("--")) {
      throw new UsageError(`unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length !== 1) {
    throw new UsageError("expected exactly one changelog path");
  }
  options.changelog = positional[0];
  if (options.since.trim().length === 0) {
    throw new UsageError("--since is required");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw new UsageError("--date must look like YYYY-MM-DD");
  }
  return options;
}

export async function run(argv: string[]): Promise<number> {
  const options = parseArgs(argv);
  const source = readFileSync(options.changelog, "utf8");
  const { commits, stats } = await readCommits("-");
  const version = options.version ?? "Unreleased";
  const next = bumpChangelog(source, version, options.date, commits);
  if (options.dryRun) {
    process.stdout.write(next);
    return 0;
  }
  writeFileSync(options.changelog, next, "utf8");
  process.stdout.write(`chgbump: ${stats.parsed} entries added to ${options.changelog}\n`);
  if (stats.skipped > 0) {
    process.stdout.write(`chgbump: skipped ${stats.skipped} unparsed lines\n`);
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      if (error instanceof UsageError) {
        process.stderr.write(`${error.message}\n${USAGE}\n`);
        process.exitCode = 2;
        return;
      }
      process.stderr.write(`${(error as Error).message}\n`);
      process.exitCode = 1;
    });
}
