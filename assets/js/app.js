/* NEXORA EGYPT — page behaviour: language, project rendering, nav, reveal. */
(function () {
  "use strict";

  var DICT = window.NEXORA_I18N || { ar: {}, en: {} };
  var PROJECTS = window.NEXORA_PROJECTS || [];
  var CATS = window.NEXORA_CATEGORIES || [];
  var STORE_KEY = "nexora-lang";
  var lang = "ar";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function lookup(key, l) {
    var pack = DICT[l] || {};
    return Object.prototype.hasOwnProperty.call(pack, key) ? pack[key] : null;
  }
  function t(key) {
    var v = lookup(key, lang);
    if (v !== null) return v;
    v = lookup(key, "ar");
    return v !== null ? v : key;
  }

  /* ---------------------------------------------------------------- language */
  function storedLang() {
    try {
      var v = localStorage.getItem(STORE_KEY);
      if (v === "ar" || v === "en") return v;
    } catch (e) {}
    return "ar";
  }

  function applyLang(next, rerender) {
    lang = next === "en" ? "en" : "ar";
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) {}

    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!el.hasAttribute("data-i18n-ar")) el.setAttribute("data-i18n-ar", el.textContent);
      var v = lookup(key, lang);
      if (v !== null) el.textContent = v;
      else el.textContent = el.getAttribute("data-i18n-ar");
    });
    $$("[data-i18n-html]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-html");
      if (!el.hasAttribute("data-i18n-ar")) el.setAttribute("data-i18n-ar", el.innerHTML);
      var v = lookup(key, lang);
      el.innerHTML = v !== null ? v : el.getAttribute("data-i18n-ar");
    });
    $$("[data-lang-btn]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-lang-btn") === lang);
    });
    $$("[data-lang-switch]").forEach(function (b) {
      b.textContent = t("lang.other");
      b.setAttribute("aria-label", lang === "ar" ? "Switch to English" : "التبديل للعربية");
    });

    if (rerender !== false) {
      renderAll();
    }
  }

  /* ---------------------------------------------------------------- projects */
  function cardHTML(p) {
    var name = p.name[lang] || p.name.ar;
    var desc = p.desc[lang] || p.desc.ar;
    var cat = CATS.filter(function (c) { return c.id === p.cat; })[0];
    var catLabel = cat ? (cat.label[lang] || cat.label.ar) : "";
    return '' +
      '<article class="card" data-reveal>' +
        '<div class="card__media">' +
          '<span class="card__tag">' + esc(catLabel) + '</span>' +
          '<img src="assets/img/projects/' + esc(p.img) + '" alt="' + esc(name) + '" loading="lazy" width="430" height="560">' +
        '</div>' +
        '<div class="card__body">' +
          '<h3>' + esc(name) + '</h3>' +
          '<p>' + esc(desc) + '</p>' +
          '<div class="card__foot">' +
            '<a class="card__visit" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
              esc(t("work.visit")) + arrow() +
            '</a>' +
            '<a class="card__visit" style="color:var(--muted)" href="project.html?id=' + esc(p.id) + '">' +
              esc(t("work.details")) + arrow() +
            '</a>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function arrow() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>';
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // projects managed in the dashboard (Firestore) replace the built-in list when present
  window.addEventListener("nexora:projects", function (e) {
    if (!Array.isArray(e.detail) || !e.detail.length) return;
    PROJECTS = e.detail;
    renderAll();
  });

  var activeCat = "all";

  function renderAll() {
    $$("[data-projects]").forEach(function (host) {
      var limit = parseInt(host.getAttribute("data-limit") || "0", 10);
      var only = host.getAttribute("data-cat");
      var list = PROJECTS.slice();
      if (only) list = list.filter(function (p) { return p.cat === only; });
      if (host.hasAttribute("data-filterable")) {
        list = activeCat === "all" ? list : list.filter(function (p) { return p.cat === activeCat; });
      }
      if (limit > 0) list = list.slice(0, limit);
      host.innerHTML = list.length ? list.map(cardHTML).join("") :
        '<p class="empty">' + esc(t("work.empty")) + "</p>";
      revealScan(host);
    });
    renderFilters();
    var countEl = $("[data-count]");
    if (countEl) countEl.textContent = String(PROJECTS.length);
  }

  function renderFilters() {
    $$("[data-filters]").forEach(function (host) {
      if (host.dataset.built === "1" && host.dataset.builtLang === lang) {
        $$(".chip", host).forEach(function (c) {
          c.classList.toggle("is-on", c.getAttribute("data-cat") === activeCat);
        });
        return;
      }
      host.innerHTML = CATS.map(function (c) {
        return '<button class="chip' + (c.id === activeCat ? " is-on" : "") + '" type="button" data-cat="' + c.id + '">' +
          esc(c.label[lang] || c.label.ar) + "</button>";
      }).join("");
      host.dataset.built = "1";
      host.dataset.builtLang = lang;
    });
  }

  /* ---------------------------------------------------------------- reveal */
  var io = null;
  function revealScan(root) {
    var nodes = $$("[data-reveal]", root || document).filter(function (n) { return !n.classList.contains("is-in"); });
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    }
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---------------------------------------------------------------- chrome */
  function initHeader() {
    var header = $(".header");
    if (header) {
      var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 8); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    var drawer = $(".drawer");
    $$("[data-drawer-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!drawer) return;
        drawer.classList.add("is-open");
        document.body.style.overflow = "hidden";
      });
    });
    function close() {
      if (!drawer) return;
      drawer.classList.remove("is-open");
      document.body.style.overflow = "";
    }
    $$("[data-drawer-close]").forEach(function (b) { b.addEventListener("click", close); });
    if (drawer) {
      drawer.addEventListener("click", function (e) { if (e.target === drawer || e.target.classList.contains("drawer__scrim")) close(); });
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

    var path = location.pathname.replace(/\/index\.html$/, "/").replace(/\/$/, "");
    $$(".nav a, .drawer__panel a").forEach(function (a) {
      var href = (a.getAttribute("href") || "").replace(/\/index\.html$/, "/").replace(/\/$/, "");
      if (href && href === path) a.classList.add("is-active");
    });
  }

  function initFilters() {
    document.addEventListener("click", function (e) {
      var chip = e.target.closest ? e.target.closest("[data-filters] .chip") : null;
      if (!chip) return;
      activeCat = chip.getAttribute("data-cat") || "all";
      renderAll();
    });
  }

  function initLangButtons() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-lang-btn]") : null;
      if (btn) { applyLang(btn.getAttribute("data-lang-btn")); return; }
      var sw = e.target.closest ? e.target.closest("[data-lang-switch]") : null;
      if (sw) { applyLang(lang === "ar" ? "en" : "ar"); }
    });
  }

  function initYear() {
    $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    initFilters();
    initLangButtons();
    initYear();
    applyLang(storedLang());
    revealScan(document);
    // safety: never leave content hidden if the observer misses it
    window.addEventListener("load", function () { setTimeout(function () { revealScan(document); }, 400); });
  });
})();
