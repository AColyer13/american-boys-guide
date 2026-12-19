# Research method

This directory is the LLM wiki and the autoresearch workspace for A Guide for Young American Boys: What the Founders Wanted. Two human-owned methods share it.

The wiki compiles sources into markdown the agent maintains. `raw/` is the source of truth. `wiki/` is the compiled knowledge. This file is the schema.

Autoresearch would let an agent iterate on `lab/train.py` against a fixed harness. That loop is not open. `program.md` is `DRAFT` and `BLOCKED` until the human approves the objective, metric, dataset, harness, time budget, and memory budget.

Application code outside `research/` stays under the root `AGENTS.md`. Nothing in this file authorizes app or UI edits.

`CLAUDE.md` is exactly the line `@AGENTS.md`. Leave it as that one line.

## Ownership

| Path | Owner | Rule |
| --- | --- | --- |
| `raw/` | Human | Read only and immutable. |
| `wiki/` | Agent | Read-write. The only place the agent files knowledge. |
| `program.md` | Human | Read only. |
| `lab/prepare.py` | Human | Read only. This is the harness. |
| `lab/train.py` | Agent | The sole mutable experiment script, and only after the program gate is approved and the harness is configured. |
| `lab/results.tsv` | Agent | Append-only and untracked. |
| `research-brief.md`, `findings.tsv`, `findings-log.md` | Immutable provenance | Preserve byte for byte. |

The brief's older loop said not to create `program.md`. The human migration created the initial blocked draft. That draft is now human read-only. The brief itself stays untouched.

## Raw sources

Humans deposit primary sources in `raw/`. Agents read those files and do not create, download, rename, or edit them. `raw/.gitkeep` only keeps the empty directory in git. It is not a source. Do not ingest it.

`raw/` currently holds no primary source. Flag that gap on the pages that depend on it. An empty provenance ledger is not a source. `findings.tsv` and `findings-log.md` are not substitutes for an opened original.

## Evidence

Use `[[page-slug]]` links. The slug is the markdown filename without `.md`. Slugs are unique across `wiki/`.

Exact primary locators only: a page, section, article, paragraph, table, figure, or other stable location in a file that was opened from `raw/`.

`KEEP` is allowed only for a Tier-1 primary source opened from `raw/`, or for a claim about what a Tier-2 document itself says after that file is opened from `raw/`. Tier-1 means a statute, patent, museum record of an object that museum holds, peer-reviewed results section, official scoring manual, or primary historical text. A number cited by a review is not a fact about the world until the original is opened from `raw/`. Tier-3 material (journalism, encyclopedias, blogs, unsourced summaries) cannot support `KEEP`.

`CONTESTED` means two high-grade opened sources disagree. Record both sides on the synthesis page and on each source page. Do not collapse them into one conclusion.

`DROP` removes an unsupported claim from the live conclusion. Record the drop in the log and leave the old text in place.

`SUPERSEDED` marks a claim that a newer opened source replaces. Keep the old text and point to the replacement.

This project's `findings.tsv` was seeded with a header only, and `findings-log.md` has no legacy narrative. If rows are ever added there, they are `LEGACY-UNVERIFIED` until the original is reopened from `raw/`. A legacy status of kept, contested, or dropped is provenance. It is not a wiki `KEEP`, `CONTESTED`, `DROP`, or `SUPERSEDED` ruling. Do not promote a legacy row to `KEEP`.

Do not invent a citation, number, quotation, date, or metric. If the file was not opened, the claim is not kept.

## Index and log

`wiki/index.md` is the catalog. Read it before a query. It has four sections in this order: Sources, Concepts, Entities, Syntheses. Entries inside each section are alphabetized by title. Each entry has a `[[page-slug]]`, a one-line summary, and the wiki status. Update the index when a page is added, renamed, or removed.

`wiki/log.md` is append-only. Add one line and do not edit earlier lines. Timestamps are UTC.

`YYYY-MM-DD HH:MM | [INGEST|QUERY|LINT] | target | summary`

`target` is a path or a page slug.

## Workflows

**Ingest.** A human has placed a new file in `raw/` and asked for ingest. Read that file. Write or update the source page, then the entity, concept, and synthesis pages it changes. Cite exact locators. Update `wiki/index.md`. Append an `[INGEST]` line.

**Query.** Read the index, then the relevant pages. Answer with `[[page-slug]]` links and primary locators. File a reusable answer back into `wiki/` as its own page or an updated synthesis. Update the index. Append a `[QUERY]` line. A legacy row cannot be cited as `KEEP`.

**Lint.** Check that every slug resolves, the index lists every content page once in the right section and in alphabetical order, contested pages show both sides, superseded text is still present, nothing outside `raw/` was promoted to `KEEP`, and orphan pages are linked. Append a `[LINT]` line. Lint does not edit the provenance files and does not fetch sources.

## Autoresearch

`program.md` stays `DRAFT` / `BLOCKED` until the human has approved all six of: objective, metric, dataset, harness, time budget, memory budget.

While the gate is blocked:

- Do not run an experiment.
- Do not invent a metric or a dataset.
- Do not edit `lab/train.py` to get around the gate.
- `lab/prepare.py` and `lab/train.py` exit `2` and print `UNCONFIGURED`.
- Do not append a results row for a run that did not happen.

`lab/results.tsv` uses tabs, never commas. Header, then one appended row per real run:

`commit	metric	memory_gb	status	description`

1. `commit` is the git commit hash of the run.
2. `metric` is the approved metric only.
3. `memory_gb` is peak memory in gigabytes.
4. `status` is `keep`, `discard`, or `crash`. These lowercase experiment outcomes are not wiki evidence statuses.
5. `description` is short and contains no tab.

The file is gitignored. Do not commit it. Do not rewrite or delete rows.

A worse experiment is logged as `discard` and left in git history. Do not `git reset`, rebase, or otherwise rewrite shared history. Do not push `main`. Do not merge.

## While this migration is blocked

Agent writes under `research/` stay inside `wiki/` and follow the evidence rules above. The lab scripts stay fail-closed. Provenance files stay byte-for-byte.
