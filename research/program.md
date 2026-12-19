# Program

Status: DRAFT
Gate: BLOCKED

This file is human read-only. Agents must not edit it.

The autoresearch loop is blocked. The human has not approved an objective, a metric, a dataset, a harness, a time budget, or a memory budget. Those values stay unset until the human writes them. A missing value is not an invitation to invent one.

## Approval

The human replaces each `UNSET` with an approved value and only then changes the gate line to exactly `Gate: APPROVED`.

Objective: UNSET
Metric: UNSET
Dataset: UNSET
Harness: UNSET
Time budget: UNSET
Memory budget: UNSET

`lab/prepare.py` stays `UNCONFIGURED` until the human edits that harness. An approved gate in this file does not configure the harness by itself. `lab/train.py` is the only experiment script an agent may edit, and only after both the gate is `APPROVED` and the harness status is `CONFIGURED`. This draft authorizes no edit and no run.

## Raw sources

`raw/` contains no deposited primary sources. `raw/.gitkeep` is a directory placeholder, not a source. Agents must not download or add sources. The immutable files `research-brief.md`, `findings.tsv`, and `findings-log.md` are provenance for the wiki seed. They are not the dataset and they are not a metric.

## Results

`lab/results.tsv` is untracked and append-only. Its header is five tab-separated columns:

`commit	metric	memory_gb	status	description`

A fail-closed run is not an experiment. Do not append a row for one. Do not commit the file.
