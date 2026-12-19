(function () {
  "use strict";

  var data = window.SITE_DATA;
  if (!data) return;

  var pagesBySlug = {};
  data.pages.forEach(function (page) {
    pagesBySlug[page.slug] = page;
  });

  var els = {
    main: document.getElementById("main"),
    nav: document.getElementById("site-nav"),
    navToggle: document.getElementById("nav-toggle"),
    themeToggle: document.getElementById("theme-toggle"),
    searchForm: document.getElementById("header-search"),
    searchInput: document.getElementById("header-q")
  };

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("abg-theme", theme);
    } catch (err) {}
    if (els.themeToggle) {
      els.themeToggle.textContent = theme === "dark" ? "Light mode" : "Dark mode";
      els.themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    }
  }

  function initTheme() {
    var stored = null;
    try {
      stored = localStorage.getItem("abg-theme");
    } catch (err) {}
    if (stored === "dark" || stored === "light") {
      applyTheme(stored);
      return;
    }
    var dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(dark ? "dark" : "light");
  }

  function parseHash() {
    var raw = (location.hash || "#/").replace(/^#/, "");
    if (!raw || raw === "/" || raw === "main") return { name: "home" };
    var qIndex = raw.indexOf("?");
    var path = qIndex === -1 ? raw : raw.slice(0, qIndex);
    var query = qIndex === -1 ? "" : raw.slice(qIndex + 1);
    var params = {};
    query.split("&").forEach(function (pair) {
      if (!pair) return;
      var parts = pair.split("=");
      params[decodeURIComponent(parts[0])] = decodeURIComponent(parts.slice(1).join("=") || "");
    });
    var parts = path.split("/").filter(Boolean);
    if (parts[0] === "guide") return { name: "guide" };
    if (parts[0] === "catalog") return { name: "catalog", type: params.type || "all", q: params.q || "" };
    if (parts[0] === "search") return { name: "search", q: params.q || parts[1] || "" };
    if (parts[0] === "brief") return { name: "page", slug: "research-brief" };
    if (parts[0] === "index") return { name: "page", slug: "index" };
    if (parts[0] === "log") return { name: "page", slug: "log" };
    if (parts[0] === "page" && parts[1]) return { name: "page", slug: decodeURIComponent(parts[1]), heading: parts[2] || "" };
    return { name: "missing", path: raw };
  }

  function setNav(route) {
    var current = "home";
    if (route.name === "guide") current = "guide";
    else if (route.name === "catalog" || route.name === "search") current = "catalog";
    else if (route.slug === "research-brief") current = "brief";
    else if (route.slug === "index") current = "index";
    else if (route.name === "page") current = "";
    Array.prototype.forEach.call(els.nav.querySelectorAll("a[data-nav]"), function (link) {
      if (link.getAttribute("data-nav") === current) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    els.nav.classList.remove("open");
    if (els.navToggle) els.navToggle.setAttribute("aria-expanded", "false");
    if (els.searchInput && route.name !== "search") els.searchInput.value = "";
    if (els.searchInput && route.name === "search") els.searchInput.value = route.q || "";
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pageHref(slug) {
    if (slug === "research-brief") return "#/brief";
    if (slug === "index") return "#/index";
    if (slug === "log") return "#/log";
    return "#/page/" + encodeURIComponent(slug);
  }

  function typeLabel(type) {
    if (type === "synthesis") return "Synthesis";
    if (type === "source") return "Source";
    if (type === "entity") return "Entity";
    if (type === "concept") return "Concept";
    if (type === "brief") return "Brief";
    if (type === "index") return "Index";
    if (type === "log") return "Log";
    return type;
  }

  function renderHome() {
    var featured = data.featured.map(function (item) {
      var page = pagesBySlug[item.slug];
      return (
        '<a class="card" href="' + pageHref(item.slug) + '">' +
        '<span class="type-pill">Synthesis</span>' +
        "<h3>" + escapeHtml(page.title) + "</h3>" +
        "<p>" + escapeHtml(page.summary) + "</p>" +
        "</a>"
      );
    }).join("");

    var counts = data.counts;
    return (
      '<section class="hero">' +
      '<p class="eyebrow">Research record</p>' +
      "<h1>" + escapeHtml(data.title) + "</h1>" +
      '<p class="lede">' + escapeHtml(data.briefLead) + "</p>" +
      '<div class="meta-row">' +
      '<span class="chip">' + counts.syntheses + " syntheses</span>" +
      '<span class="chip">' + counts.sources + " sources</span>" +
      '<span class="chip">' + counts.entities + " entities</span>" +
      '<span class="chip">' + counts.concepts + " concepts</span>" +
      "</div>" +
      "</section>" +
      '<section class="section featured">' +
      "<h2>Featured reading</h2>" +
      '<div class="grid">' + featured + "</div>" +
      "</section>" +
      '<section class="section">' +
      "<h2>The nine questions</h2>" +
      '<ol class="guide-list">' +
      data.questions.map(function (q) {
        var page = pagesBySlug[q.slug];
        return (
          "<li><div>" +
          '<a href="' + pageHref(q.slug) + '">' + escapeHtml(page.title) + "</a>" +
          "<p>" + escapeHtml(q.text) + "</p>" +
          "</div></li>"
        );
      }).join("") +
      "</ol>" +
      '<p><a href="#/guide">Open the full reading guide</a> · <a href="#/brief">Read the research brief</a> · <a href="#/index">Open the wiki index</a></p>' +
      "</section>"
    );
  }

  function renderGuide() {
    var items = data.guide.map(function (item) {
      var page = pagesBySlug[item.slug];
      return (
        "<li><div>" +
        '<span class="type-pill">' + escapeHtml(item.kicker) + "</span> " +
        '<a href="' + pageHref(item.slug) + '">' + escapeHtml(page.title) + "</a>" +
        "<p>" + escapeHtml(page.summary) + "</p>" +
        (item.question ? "<p>" + escapeHtml(item.question) + "</p>" : "") +
        "</div></li>"
      );
    }).join("");
    return (
      '<section class="hero">' +
      '<p class="eyebrow">Reading guide</p>' +
      "<h1>Across the syntheses</h1>" +
      "<p class=\"lede\">" + escapeHtml(data.guideLead) + "</p>" +
      "</section>" +
      '<section class="section panel" style="padding:1rem 1.1rem 0.4rem">' +
      '<ol class="guide-list">' + items + "</ol>" +
      "</section>"
    );
  }

  function catalogPages(type, q) {
    var query = (q || "").trim().toLowerCase();
    return data.pages.filter(function (page) {
      if (type && type !== "all") {
        if (type === "syntheses" && page.type !== "synthesis") return false;
        if (type === "sources" && page.type !== "source") return false;
        if (type === "entities" && page.type !== "entity") return false;
        if (type === "concepts" && page.type !== "concept") return false;
        if (type === "record" && ["brief", "index", "log"].indexOf(page.type) === -1) return false;
      }
      if (!query) return true;
      return page.searchText.indexOf(query) !== -1;
    });
  }

  function renderCatalog(route) {
    var type = route.type || "all";
    var q = route.q || "";
    var pages = catalogPages(type, q);
    var options = [
      ["all", "All pages"],
      ["syntheses", "Syntheses"],
      ["sources", "Sources"],
      ["entities", "Entities"],
      ["concepts", "Concepts"],
      ["record", "Brief, index, and log"]
    ].map(function (pair) {
      return '<option value="' + pair[0] + '"' + (pair[0] === type ? " selected" : "") + ">" + pair[1] + "</option>";
    }).join("");

    return (
      '<section class="hero">' +
      '<p class="eyebrow">Catalog</p>' +
      "<h1>Wiki pages</h1>" +
      "<p class=\"lede\">" + escapeHtml(data.catalogLead) + "</p>" +
      "</section>" +
      '<form class="filters" id="catalog-form">' +
      '<div class="filter-row">' +
      '<div><label for="catalog-type">Type</label><select id="catalog-type">' + options + "</select></div>" +
      '<div style="flex:1"><label for="catalog-q">Filter text</label><input id="catalog-q" type="search" value="' + escapeHtml(q) + '" placeholder="Title, slug, or wording from the page"></div>' +
      "</div>" +
      "</form>" +
      '<p class="empty">' + pages.length + " page" + (pages.length === 1 ? "" : "s") + "</p>" +
      '<ul class="catalog-list">' +
      pages.map(function (page) {
        return (
          "<li>" +
          '<span class="type-pill">' + escapeHtml(typeLabel(page.type)) + "</span> " +
          '<a href="' + pageHref(page.slug) + '">' + escapeHtml(page.title) + "</a>" +
          "<p>" + escapeHtml(page.summary) + "</p>" +
          "</li>"
        );
      }).join("") +
      "</ul>"
    );
  }

  function snippet(page, query) {
    var text = page.plain;
    var lower = text.toLowerCase();
    var idx = lower.indexOf(query.toLowerCase());
    if (idx === -1) return escapeHtml(page.summary);
    var start = Math.max(0, idx - 70);
    var end = Math.min(text.length, idx + query.length + 90);
    var piece = (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
    var safe = escapeHtml(piece);
    var re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig");
    return safe.replace(re, function (match) {
      return "<mark>" + match + "</mark>";
    });
  }

  function renderSearch(route) {
    var q = (route.q || "").trim();
    var results = q ? catalogPages("all", q) : [];
    return (
      '<section class="hero">' +
      '<p class="eyebrow">Search</p>' +
      "<h1>Full-text search</h1>" +
      "<p class=\"lede\">Search titles, summaries, and the compiled wiki text.</p>" +
      "</section>" +
      '<form class="search-panel" id="search-form">' +
      '<label for="search-q">Query</label>' +
      '<input id="search-q" type="search" value="' + escapeHtml(q) + '" placeholder="Search the research record">' +
      "</form>" +
      (q
        ? '<p class="empty">' + results.length + " result" + (results.length === 1 ? "" : "s") + " for “" + escapeHtml(q) + "”</p>"
        : '<p class="empty">Enter a word or phrase from the opened texts or the wiki pages.</p>') +
      '<ul class="catalog-list">' +
      results.map(function (page) {
        return (
          '<li class="search-hit">' +
          '<span class="type-pill">' + escapeHtml(typeLabel(page.type)) + "</span> " +
          '<a href="' + pageHref(page.slug) + '">' + escapeHtml(page.title) + "</a>" +
          "<p>" + snippet(page, q) + "</p>" +
          "</li>"
        );
      }).join("") +
      "</ul>"
    );
  }

  function renderPage(route) {
    var page = pagesBySlug[route.slug];
    if (!page) {
      return (
        '<section class="hero"><h1>Page not in this record</h1>' +
        "<p>No compiled wiki page uses the slug <code>" + escapeHtml(route.slug) + "</code>.</p>" +
        '<p><a href="#/catalog">Return to the catalog</a></p></section>'
      );
    }
    var toc = "";
    if (page.headings && page.headings.length) {
      toc =
        '<nav class="toc" aria-label="On this page"><strong>On this page</strong><ol>' +
        page.headings.map(function (heading) {
          return '<li><a href="#/page/' + encodeURIComponent(page.slug) + "/" + encodeURIComponent(heading.id) + '">' + escapeHtml(heading.text) + "</a></li>";
        }).join("") +
        "</ol></nav>";
    }
    var backlinks = "";
    if (page.backlinks && page.backlinks.length) {
      backlinks =
        '<nav class="backlinks" aria-label="Pages that link here"><strong>Pages that link here</strong><ul>' +
        page.backlinks.map(function (slug) {
          var other = pagesBySlug[slug];
          return "<li><a href=\"" + pageHref(slug) + "\">" + escapeHtml(other ? other.title : slug) + "</a></li>";
        }).join("") +
        "</ul></nav>";
    }
    return (
      '<article class="article">' +
      '<header class="article-header">' +
      '<p class="eyebrow">' + escapeHtml(typeLabel(page.type)) + "</p>" +
      "<h1>" + escapeHtml(page.title) + "</h1>" +
      "</header>" +
      '<div class="prose">' + page.html + "</div>" +
      toc +
      backlinks +
      "</article>"
    );
  }

  function render() {
    var route = parseHash();
    setNav(route);
    var html = "";
    if (route.name === "home") html = renderHome();
    else if (route.name === "guide") html = renderGuide();
    else if (route.name === "catalog") html = renderCatalog(route);
    else if (route.name === "search") html = renderSearch(route);
    else if (route.name === "page") html = renderPage(route);
    else {
      html = '<section class="hero"><h1>That address is not in the guide</h1><p><a href="#/">Return home</a></p></section>';
    }
    var active = document.activeElement;
    var restore = null;
    if (active && (active.id === "catalog-q" || active.id === "search-q" || active.id === "header-q")) {
      restore = { id: active.id, start: active.selectionStart, end: active.selectionEnd };
    }
    els.main.innerHTML = html;
    document.title = route.name === "page" && pagesBySlug[route.slug]
      ? pagesBySlug[route.slug].title + " · " + data.title
      : data.title;
    bindView(route);
    if (restore) {
      var field = document.getElementById(restore.id);
      if (field) {
        field.focus();
        if (typeof restore.start === "number") field.setSelectionRange(restore.start, restore.end);
      }
    } else if (route.heading) {
      var target = document.getElementById(route.heading);
      if (target) target.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
      els.main.focus({ preventScroll: true });
    }
  }

  function bindView(route) {
    var catalogForm = document.getElementById("catalog-form");
    if (catalogForm) {
      var typeEl = document.getElementById("catalog-type");
      var qEl = document.getElementById("catalog-q");
      function go() {
        var next = "#/catalog?type=" + encodeURIComponent(typeEl.value) + "&q=" + encodeURIComponent(qEl.value);
        if (location.hash !== next) location.hash = next;
        else render();
      }
      typeEl.addEventListener("change", go);
      qEl.addEventListener("input", go);
    }
    var searchForm = document.getElementById("search-form");
    if (searchForm) {
      var searchQ = document.getElementById("search-q");
      searchQ.addEventListener("input", function () {
        location.hash = "#/search?q=" + encodeURIComponent(searchQ.value);
      });
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        location.hash = "#/search?q=" + encodeURIComponent(searchQ.value);
      });
      if (route.name === "search") searchQ.focus();
    }
  }

  if (els.navToggle) {
    els.navToggle.addEventListener("click", function () {
      var open = !els.nav.classList.contains("open");
      els.nav.classList.toggle("open", open);
      els.navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (els.themeToggle) {
    els.themeToggle.addEventListener("click", function () {
      applyTheme(currentTheme() === "dark" ? "light" : "dark");
    });
  }

  if (els.searchForm) {
    els.searchForm.addEventListener("submit", function (event) {
      event.preventDefault();
      location.hash = "#/search?q=" + encodeURIComponent(els.searchInput.value || "");
    });
  }

  var skip = document.querySelector(".skip");
  if (skip) {
    skip.addEventListener("click", function (event) {
      event.preventDefault();
      els.main.focus({ preventScroll: true });
    });
  }

  window.addEventListener("hashchange", render);
  initTheme();
  if (!location.hash) location.hash = "#/";
  else render();
})();
