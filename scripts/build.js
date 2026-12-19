#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const RESEARCH = path.join(ROOT, "research");
const WIKI = path.join(RESEARCH, "wiki");
const SITE_SRC = path.join(ROOT, "site");
const OUT = path.join(ROOT, "_site");

const EXPECTED = {
  syntheses: 10,
  sources: 86,
  entities: 20,
  concepts: 11,
};

const TYPE_DIRS = [
  { dir: "syntheses", type: "synthesis" },
  { dir: "sources", type: "source" },
  { dir: "entities", type: "entity" },
  { dir: "concepts", type: "concept" },
];

const FEATURED = [
  "how-young-men-should-act",
  "their-words-and-the-present",
  "what-came-later",
];

const GUIDE_ORDER = [
  "how-young-men-should-act",
  "why-they-built-the-government",
  "religion-virtue-and-a-free-people",
  "what-pursuit-of-happiness-meant",
  "the-life-of-a-citizen",
  "property-power-and-leveling",
  "their-words-and-the-present",
  "what-came-later",
  "what-they-told-the-young-to-read",
  "sayings-set-aside",
];

function fail(message) {
  console.error("build failed: " + message);
  process.exit(1);
}

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

function rmrf(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugifyHeading(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "section";
}

function listMarkdown(dir) {
  if (!fs.existsSync(dir)) fail("missing directory " + dir);
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort();
}

function firstHeading(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : "";
}

function statusLine(markdown) {
  const match = markdown.match(/^Status:\s*(.+)$/m);
  return match ? match[1].trim() : "";
}

function stripMarkdown(markdown) {
  return markdown
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseIndex(markdown) {
  const entries = {};
  const sections = { Sources: [], Concepts: [], Entities: [], Syntheses: [] };
  let current = null;
  markdown.split(/\n/).forEach((line) => {
    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      current = heading[1].trim();
      return;
    }
    const item = line.match(/^\s*-\s+\[\[([^\]]+)\]\]\s*(?:—|-)?\s*(.*)$/);
    if (item && current && sections[current]) {
      const slug = item[1].trim();
      const summary = item[2].trim();
      entries[slug] = summary;
      sections[current].push({ slug, summary });
    }
  });
  return { entries, sections };
}

function parseBrief(markdown) {
  const topic = (markdown.match(/^Topic:\s*(.+)$/m) || [])[1] || "";
  const leadMatch = markdown.split(/^## Questions\s*$/m);
  const paragraphs = leadMatch[0]
    .replace(/^#.*$/m, "")
    .replace(/^Topic:.*$/m, "")
    .trim()
    .split(/\n\n+/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const lead = paragraphs[0] || topic;
  const questions = [];
  const body = leadMatch[1] || "";
  const re = /^(\d+)\.\s+([\s\S]*?)(?=^\d+\.\s+|\s*$)/gm;
  let match;
  while ((match = re.exec(body))) {
    questions.push({
      number: Number(match[1]),
      text: match[2].replace(/\s+/g, " ").trim(),
    });
  }
  const keepRule = paragraphs[1] || "";
  const interpretationRule =
    (paragraphs[0] || "")
      .split(/(?<=\.)\s+/)
      .filter((sentence) => /Interpretation|present|later/i.test(sentence))
      .join(" ") || paragraphs[0] || "";
  return { topic, lead, questions, keepRule, interpretationRule };
}

function questionNumberFromSummary(summary) {
  const match = String(summary).match(/Question\s+(\d+)/i);
  return match ? Number(match[1]) : null;
}

function collectWikiLinks(markdown) {
  const links = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let match;
  while ((match = re.exec(markdown))) links.push(match[1].trim());
  return links;
}

function renderInline(text, ctx) {
  const slots = [];
  function stash(html) {
    const token = "@@SLOT" + slots.length + "@@";
    slots.push(html);
    return token;
  }

  let out = escapeHtml(text);

  out = out.replace(/`([^`]+)`/g, (_, code) => stash("<code>" + code + "</code>"));

  out = out.replace(/\[\[([^\]]+)\]\]/g, (_, raw) => {
    const slug = raw.trim();
    const page = ctx.pagesBySlug[slug];
    if (!page) {
      ctx.missingLinks.push({ from: ctx.currentSlug, slug });
      return stash(
        '<span class="wiki-link missing" title="Unresolved wiki link">' +
          escapeHtml(slug) +
          "</span>"
      );
    }
    const href =
      slug === "research-brief"
        ? "#/brief"
        : slug === "index"
          ? "#/index"
          : slug === "log"
            ? "#/log"
            : "#/page/" + encodeURIComponent(slug);
    return stash(
      '<a class="wiki-link" href="' + href + '">' + escapeHtml(page.title) + "</a>"
    );
  });

  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    (_, label, href) =>
      stash(
        '<a href="' +
          href +
          '" rel="noopener noreferrer">' +
          label +
          "</a>"
      )
  );

  out = out.replace(
    /(^|[\s(])((https?:\/\/)[^\s<]+[^\s<.,;:)"'])/g,
    (_, lead, href) =>
      lead +
      stash(
        '<a href="' + href + '" rel="noopener noreferrer">' + href + "</a>"
      )
  );

  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  out = out.replace(
    /\b(KEEP|CONTESTED|DROP|SUPERSEDED|Interpretation)\b/g,
    (word) => {
      const cls = {
        KEEP: "status-keep",
        CONTESTED: "status-contested",
        DROP: "status-drop",
        SUPERSEDED: "status-superseded",
        Interpretation: "status-interpretation",
      }[word];
      return '<span class="status ' + cls + '">' + word + "</span>";
    }
  );

  slots.forEach((html, i) => {
    out = out.replace("@@SLOT" + i + "@@", html);
  });
  return out;
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function renderMarkdown(markdown, ctx) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const headings = [];
  const usedIds = {};
  let i = 0;

  function uniqueId(text) {
    let id = slugifyHeading(text);
    if (usedIds[id]) {
      usedIds[id] += 1;
      id = id + "-" + usedIds[id];
    } else {
      usedIds[id] = 1;
    }
    return id;
  }

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const fence = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        fence.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      html.push("<pre><code>" + escapeHtml(fence.join("\n")) + "</code></pre>");
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = uniqueId(text);
      if (level > 1) headings.push({ id, text, level });
      html.push(
        "<h" +
          level +
          ' id="' +
          id +
          '">' +
          renderInline(text, ctx) +
          "</h" +
          level +
          ">"
      );
      i += 1;
      continue;
    }

    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      html.push("<hr>");
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      html.push(
        "<blockquote><p>" +
          renderInline(quote.join(" "), ctx) +
          "</p></blockquote>"
      );
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      html.push("<table><thead><tr>");
      headers.forEach((cell) => {
        html.push("<th>" + renderInline(cell, ctx) + "</th>");
      });
      html.push("</tr></thead><tbody>");
      rows.forEach((row) => {
        html.push("<tr>");
        headers.forEach((_, idx) => {
          html.push("<td>" + renderInline(row[idx] || "", ctx) + "</td>");
        });
        html.push("</tr>");
      });
      html.push("</tbody></table>");
      continue;
    }

    const ul = line.match(/^\s*[-*]\s+(.+)$/);
    const ol = line.match(/^\s*\d+\.\s+(.+)$/);
    if (ul || ol) {
      const ordered = Boolean(ol);
      const tag = ordered ? "ol" : "ul";
      html.push("<" + tag + ">");
      while (i < lines.length) {
        const item = ordered
          ? lines[i].match(/^\s*\d+\.\s+(.+)$/)
          : lines[i].match(/^\s*[-*]\s+(.+)$/);
        if (!item) break;
        html.push("<li>" + renderInline(item[1], ctx) + "</li>");
        i += 1;
      }
      html.push("</" + tag + ">");
      continue;
    }

    const para = [line.trim()];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !/^```/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    html.push("<p>" + renderInline(para.join(" "), ctx) + "</p>");
  }

  return { html: html.join("\n"), headings };
}

function pageHref(slug) {
  if (slug === "research-brief") return "#/brief";
  if (slug === "index") return "#/index";
  if (slug === "log") return "#/log";
  return "#/page/" + encodeURIComponent(slug);
}

function loadAllowlistedPages() {
  const pages = [];

  const briefPath = path.join(RESEARCH, "research-brief.md");
  const indexPath = path.join(WIKI, "index.md");
  const logPath = path.join(WIKI, "log.md");
  if (!fs.existsSync(briefPath)) fail("missing research/research-brief.md");
  if (!fs.existsSync(indexPath)) fail("missing research/wiki/index.md");
  if (!fs.existsSync(logPath)) fail("missing research/wiki/log.md");

  pages.push({
    slug: "research-brief",
    type: "brief",
    sourcePath: "research/research-brief.md",
    markdown: read(briefPath),
  });
  pages.push({
    slug: "index",
    type: "index",
    sourcePath: "research/wiki/index.md",
    markdown: read(indexPath),
  });
  pages.push({
    slug: "log",
    type: "log",
    sourcePath: "research/wiki/log.md",
    markdown: read(logPath),
  });

  TYPE_DIRS.forEach(({ dir, type }) => {
    const files = listMarkdown(path.join(WIKI, dir));
    if (files.length !== EXPECTED[dir]) {
      fail(
        "expected " +
          EXPECTED[dir] +
          " " +
          dir +
          ", found " +
          files.length
      );
    }
    files.forEach((name) => {
      const slug = name.replace(/\.md$/, "");
      pages.push({
        slug,
        type,
        sourcePath: "research/wiki/" + dir + "/" + name,
        markdown: read(path.join(WIKI, dir, name)),
      });
    });
  });

  const slugs = new Set();
  pages.forEach((page) => {
    if (slugs.has(page.slug)) fail("duplicate slug " + page.slug);
    slugs.add(page.slug);
    page.title = firstHeading(page.markdown) || page.slug;
    page.statusLine = statusLine(page.markdown);
    page.plain = stripMarkdown(page.markdown);
    page.links = collectWikiLinks(page.markdown);
  });

  return pages;
}

function buildSiteData(pages) {
  const index = parseIndex(pages.find((page) => page.slug === "index").markdown);
  const brief = parseBrief(
    pages.find((page) => page.slug === "research-brief").markdown
  );
  const pagesBySlug = {};
  pages.forEach((page) => {
    pagesBySlug[page.slug] = page;
    page.summary =
      index.entries[page.slug] ||
      page.statusLine ||
      page.plain.slice(0, 220);
  });

  const missingLinks = [];
  const ctxBase = { pagesBySlug, missingLinks };

  pages.forEach((page) => {
    const ctx = Object.assign({ currentSlug: page.slug }, ctxBase);
    const rendered = renderMarkdown(page.markdown, ctx);
    page.html = rendered.html.replace(/^<h1\b[^>]*>[\s\S]*?<\/h1>\s*/, "");
    page.headings = rendered.headings;
    page.statusHtml = page.statusLine
      ? renderInline(page.statusLine, ctx)
      : "";
    page.searchText = (
      page.title +
      " " +
      page.slug +
      " " +
      page.summary +
      " " +
      page.plain
    ).toLowerCase();
  });

  if (missingLinks.length) {
    fail(
      "unresolved wiki links: " +
        missingLinks
          .slice(0, 8)
          .map((item) => item.from + " -> " + item.slug)
          .join(", ")
    );
  }

  const inbound = {};
  pages.forEach((page) => {
    inbound[page.slug] = [];
  });
  pages.forEach((page) => {
    const seen = new Set();
    page.links.forEach((slug) => {
      if (!pagesBySlug[slug] || slug === page.slug || seen.has(slug)) return;
      seen.add(slug);
      inbound[slug].push(page.slug);
    });
  });
  pages.forEach((page) => {
    page.backlinks = inbound[page.slug].sort((a, b) =>
      pagesBySlug[a].title.localeCompare(pagesBySlug[b].title)
    );
  });

  const synthesesByQuestion = {};
  pages
    .filter((page) => page.type === "synthesis")
    .forEach((page) => {
      const number = questionNumberFromSummary(page.summary);
      if (number) synthesesByQuestion[number] = page.slug;
    });

  const questions = brief.questions.map((question) => {
    const slug = synthesesByQuestion[question.number];
    if (!slug) fail("no synthesis mapped to brief question " + question.number);
    return { number: question.number, text: question.text, slug };
  });

  const guide = GUIDE_ORDER.map((slug, idx) => {
    const page = pagesBySlug[slug];
    if (!page) fail("reading guide slug missing: " + slug);
    const question = questions.find((item) => item.slug === slug);
    return {
      slug,
      kicker: question ? "Question " + question.number : page.title,
      question: question ? question.text : "",
      order: idx + 1,
    };
  });

  const featured = FEATURED.map((slug) => {
    const page = pagesBySlug[slug];
    if (!page) fail("featured slug missing: " + slug);
    return { slug, kicker: page.title };
  });

  const counts = {
    syntheses: pages.filter((page) => page.type === "synthesis").length,
    sources: pages.filter((page) => page.type === "source").length,
    entities: pages.filter((page) => page.type === "entity").length,
    concepts: pages.filter((page) => page.type === "concept").length,
    pages: pages.length,
  };

  return {
    title: "A Guide for Young American Boys: What the Founders Wanted",
    briefLead: brief.lead,
    briefKeepRule: brief.keepRule,
    guideLead: brief.interpretationRule,
    catalogLead: "Catalog of the wiki. Read this before a query.",
    counts,
    featured,
    questions,
    guide,
    pages: pages.map((page) => ({
      slug: page.slug,
      type: page.type,
      title: page.title,
      summary: page.summary,
      statusLine: page.statusLine,
      statusHtml: page.statusHtml,
      html: page.html,
      headings: page.headings,
      backlinks: page.backlinks,
      plain: page.plain,
      searchText: page.searchText,
      sourcePath: page.sourcePath,
    })),
  };
}

function renderIndexHtml(data) {
  const noscriptItems = data.pages
    .filter((page) => page.type === "synthesis")
    .map(
      (page) =>
        "<li><a href=\"" +
        pageHref(page.slug) +
        "\">" +
        escapeHtml(page.title) +
        "</a></li>"
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(data.title)}</title>
  <meta name="description" content="${escapeHtml(data.briefLead)}">
  <link rel="icon" href="./favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="#/">
        <span class="brand-kicker">A Guide for Young American Boys</span>
        <span class="brand-title">What the Founders Wanted</span>
      </a>
      <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="site-nav" id="site-nav" aria-label="Primary">
        <a href="#/" data-nav="home">Home</a>
        <a href="#/guide" data-nav="guide">Reading guide</a>
        <a href="#/catalog" data-nav="catalog">Catalog</a>
        <a href="#/brief" data-nav="brief">Brief</a>
        <a href="#/index" data-nav="index">Index</a>
        <form id="header-search" role="search">
          <label class="skip" for="header-q">Search</label>
          <input id="header-q" type="search" placeholder="Search" autocomplete="off">
        </form>
        <button class="theme-toggle" id="theme-toggle" type="button">Dark mode</button>
      </nav>
    </div>
  </header>
  <noscript>
    <div class="noscript">
      <p>This edition needs JavaScript for search and hash routing. The syntheses are:</p>
      <ul>${noscriptItems}</ul>
    </div>
  </noscript>
  <main id="main" tabindex="-1"></main>
  <footer class="site-footer">
    <p>${escapeHtml(data.title)}</p>
    <p>Compiled from the research wiki: ${data.counts.syntheses} syntheses, ${data.counts.sources} sources, ${data.counts.entities} entities, and ${data.counts.concepts} concepts.</p>
    <p><a href="#/log">Wiki log</a> · <a href="#/brief">Research brief</a> · <a href="#/index">Index</a></p>
  </footer>
  <script src="./data.js"></script>
  <script src="./app.js"></script>
</body>
</html>
`;
}

function copyAllowlistedAssets() {
  const allow = ["styles.css", "app.js"];
  allow.forEach((name) => {
    const from = path.join(SITE_SRC, name);
    if (!fs.existsSync(from)) fail("missing site/" + name);
    fs.copyFileSync(from, path.join(OUT, name));
  });
}

function verifyOutput(data) {
  const required = [
    "index.html",
    ".nojekyll",
    "styles.css",
    "app.js",
    "data.js",
    "favicon.svg",
  ];
  required.forEach((name) => {
    if (!fs.existsSync(path.join(OUT, name))) fail("missing _site/" + name);
  });
  const html = read(path.join(OUT, "index.html"));
  if (!html.includes('href="./styles.css"')) fail("index.html missing relative stylesheet");
  if (!html.includes('src="./app.js"')) fail("index.html missing relative app script");
  if (!html.includes('src="./data.js"')) fail("index.html missing relative data script");
  if (html.includes('href="/') || html.includes('src="/')) {
    fail("index.html contains a root-absolute asset path");
  }
  if (data.counts.syntheses !== 10) fail("synthesis count mismatch");
  if (data.counts.sources !== 86) fail("source count mismatch");
  if (data.counts.entities !== 20) fail("entity count mismatch");
  if (data.counts.concepts !== 11) fail("concept count mismatch");
}

function main() {
  const pages = loadAllowlistedPages();
  const data = buildSiteData(pages);

  rmrf(OUT);
  fs.mkdirSync(OUT, { recursive: true });
  write(path.join(OUT, ".nojekyll"), "");
  write(
    path.join(OUT, "favicon.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#f3ead3"/><rect x="3" y="3" width="26" height="26" fill="none" stroke="#7a1f1f" stroke-width="2"/><text x="16" y="21" text-anchor="middle" font-size="14" font-family="Georgia, serif" fill="#1c1610">G</text></svg>\n'
  );
  write(path.join(OUT, "index.html"), renderIndexHtml(data));
  write(
    path.join(OUT, "data.js"),
    "window.SITE_DATA = " + JSON.stringify(data) + ";\n"
  );
  copyAllowlistedAssets();
  verifyOutput(data);

  console.log(
    "built _site with " +
      data.counts.pages +
      " pages (" +
      data.counts.syntheses +
      " syntheses, " +
      data.counts.sources +
      " sources, " +
      data.counts.entities +
      " entities, " +
      data.counts.concepts +
      " concepts)"
  );
}

main();
