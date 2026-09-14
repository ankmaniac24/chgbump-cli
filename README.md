# chgbump-cli

`chgbump` collects conventional commit titles and folds them into a dated
changelog section. Records arrive as JSONL — one object per line, either from a
pipe or from a file — so the tool can sit at the end of a git hook, a release
script, or a CI step without shelling out to git itself.

The notes below follow the order of the data flow: input, transform, output,
then the development loop.

## Quick start

```sh
node --experimental-strip-types src/cli.ts CHANGELOG.md \
  --since v1.2.0 --version 1.3.0 --date 2024-05-02 < commits.jsonl
```

A record stream looks like this:

```jsonl
{"hash":"9f2c1ab","subject":"feat(cli): accept stdin as a commit source"}
{"hash":"41d0e77","subject":"feat(parser)!: treat bang headers as breaking"}
{"hash":"b7a3102","subject":"fix(stream): skip malformed lines","body":"BREAKING CHANGE: exit code is now 0"}
```

and the resulting section, spliced under the document header:

```md
## [1.3.0] - 2024-05-02

### Features

- **cli:** accept stdin as a commit source (9f2c1ab)
- **parser:** treat bang headers as breaking (41d0e77)

### Fixes

- **stream:** skip malformed lines (b7a3102)
```

## How it works

1. `src/jsonl.ts` reads the stream line by line and drops blank or unparsable
   records, counting them in the summary.
2. `src/conventional.ts` matches the header against a closed set of types and
   lifts `scope`, `!`, and `BREAKING CHANGE:` trailers into flags.
3. `src/changelog.ts` groups entries in a fixed section order and splices the
   rendered block before the first existing `## ` heading.
4. `src/cli.ts` validates the flags, then either writes the file or prints it.

## Options

| Flag | Required | Meaning |
| --- | --- | --- |
| `CHANGELOG.md` | yes | file rewritten in place |
| `--since <tag>` | yes | lower bound of the range, recorded for the operator |
| `--version <label>` | no | section label, defaults to `Unreleased` |
| `--date <YYYY-MM-DD>` | no | section date, defaults to today |
| `--dry-run` | no | print the result and leave the file untouched |

Exit codes: `0` on success, `1` for I/O failures, `2` for usage errors.

## Project layout

- `src/conventional.ts` — header grammar and entry formatting
- `src/changelog.ts` — grouping, rendering, splice point
- `src/jsonl.ts` — stream reader and record decoding
- `src/cli.ts` — flags, file I/O, exit codes
- `tests/chgbump.test.ts` — parser, renderer, reader, and flag cases

## Development and tests

```sh
npm test
```

The suite runs on `node:test` with the type-stripping loader; there is no build
step and no dependency tree to install.

## Limitations

Unknown commit types are skipped rather than bucketed into an "Other" section.
The splice point is the first `## ` heading, so documents without one gain a new
section at the end. `--since` is descriptive only; filtering happens upstream.

## License

MIT. See `LICENSE`.
