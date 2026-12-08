import test from "node:test";
import assert from "node:assert/strict";

import { applyBody, formatEntry, parseHeader } from "../src/conventional.ts";
import { bumpChangelog, renderSection } from "../src/changelog.ts";
import { parseRecord } from "../src/jsonl.ts";
import { UsageError, parseArgs } from "../src/cli.ts";

test("parses type, scope and subject", () => {
  const commit = parseHeader("feat(cli): accept stdin as a commit source");
  assert.ok(commit);
  assert.equal(commit.type, "feat");
  assert.equal(commit.scope, "cli");
  assert.equal(commit.subject, "accept stdin as a commit source");
  assert.equal(commit.breaking, false);
});

test("rejects unknown types and plain sentences", () => {
  assert.equal(parseHeader("wip: something"), null);
  assert.equal(parseHeader("update readme"), null);
  assert.equal(parseHeader("   "), null);
});

test("bang header marks the commit breaking", () => {
  const commit = parseHeader("feat(parser)!: treat bang headers as breaking");
  assert.ok(commit);
  assert.equal(commit.breaking, true);
});

test("BREAKING CHANGE trailer promotes the flag", () => {
  const commit = parseHeader("fix(stream): skip malformed lines");
  assert.ok(commit);
  const promoted = applyBody(commit, "Some text\n\nBREAKING CHANGE: exit code is now 0");
  assert.equal(promoted.breaking, true);
  assert.equal(commit.breaking, false);
});

test("keeps plain bodies untouched", () => {
  const commit = parseHeader("docs: describe the stream format");
  assert.ok(commit);
  const kept = applyBody(commit, "No trailer in this body.");
  assert.equal(kept.breaking, false);
  assert.equal(kept, commit);
});

test("formats entries with scope and short hash", () => {
  const commit = {
    hash: "9f2c1ab77c",
    type: "feat",
    scope: "cli",
    subject: "accept stdin",
    breaking: false,
  };
  assert.equal(formatEntry(commit), "- **cli:** accept stdin (9f2c1ab)");
});

test("renders sections in the fixed order", () => {
  const commits = [
    { hash: "aaa1111", type: "fix", scope: null, subject: "guard empty input", breaking: false },
    { hash: "bbb2222", type: "feat", scope: "cli", subject: "add dry run", breaking: false },
  ];
  const section = renderSection("1.3.0", "2024-05-02", commits);
  assert.ok(section.startsWith("## [1.3.0] - 2024-05-02"));
  assert.ok(section.indexOf("### Features") < section.indexOf("### Fixes"));
});

test("splices the new section before the first heading", () => {
  const source = "# Changelog\n\n## [1.2.0] - 2024-03-01\n\n- old entry\n";
  const commits = [
    { hash: "bbb2222", type: "feat", scope: null, subject: "add dry run", breaking: false },
  ];
  const next = bumpChangelog(source, "1.3.0", "2024-05-02", commits);
  assert.ok(next.startsWith("# Changelog"));
  assert.ok(next.indexOf("## [1.3.0]") < next.indexOf("## [1.2.0]"));
});

test("decodes JSONL records and tolerates bad lines", () => {
  const commit = parseRecord('{"hash":"9f2c1ab","subject":"feat(cli): accept stdin"}');
  assert.ok(commit);
  assert.equal(commit.hash, "9f2c1ab");
  assert.equal(parseRecord("not json"), null);
  assert.equal(parseRecord('{"hash":"abc"}'), null);
  const chore = parseRecord('{"subject":"chore: tidy"}');
  assert.ok(chore);
  assert.equal(chore.type, "chore");
});

test("cli requires a path and --since", () => {
  const options = parseArgs(["CHANGELOG.md", "--since", "v1.2.0", "--dry-run"]);
  assert.equal(options.changelog, "CHANGELOG.md");
  assert.equal(options.since, "v1.2.0");
  assert.equal(options.dryRun, true);
  assert.throws(() => parseArgs(["CHANGELOG.md"]), UsageError);
  assert.throws(
    () => parseArgs(["CHANGELOG.md", "--since", "v1.0.0", "--date", "02-05-2024"]),
    UsageError,
  );
});
