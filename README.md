# A Guide for Young American Boys: What the Founders Wanted

A short guide to what the American founders wrote about how young men should live, and why they thought the republic depended on that kind of life. The published site is a static GitHub Pages edition compiled from the research wiki in `research/`.

## Build the site

The compiler uses only Node.js built-in modules. No packages are required.

```bash
node scripts/build.js
```

That writes `_site/`, including `index.html` and `.nojekyll`. Open `_site/index.html` through a local static server if you want to click through the hash routes (`#/...`).

The live project site is meant to be served at [https://acolyer13.github.io/american-boys-guide/](https://acolyer13.github.io/american-boys-guide/). Asset paths are relative (`./`) so the same build works under that subdirectory.

## Research

`research/` is a separate wiki. Its rules are in `research/AGENTS.md`. The autoresearch loop in `research/program.md` is `DRAFT` / `BLOCKED`. Do not run anything in `research/lab/`.

Questions for the guide are in `research/research-brief.md`. Filed claims live under `research/wiki/`. The provenance files `research-brief.md`, `findings.tsv`, and `findings-log.md` stay as seeded.

The site build reads an allowlist of those files: the brief, the wiki index and log, and every synthesis, source, entity, and concept page. It does not copy the lab, the program, or the provenance ledgers into `_site/`.
