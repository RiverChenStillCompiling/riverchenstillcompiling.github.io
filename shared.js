/* ==========================================================================
   Shared Theme, Bilingual State, Scroll Reveal, Hash Filter & Hero Parallax
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_LANG = "ap_site_lang";
  const STORAGE_THEME = "ap_site_theme";

  function safeGet(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (_) {
      /* Ignore storage restrictions */
    }
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  const state = {
    lang: safeGet(STORAGE_LANG, "zh"),
    // 没手动选过时跟随系统：系统是深色就用夜读模式
    theme: safeGet(STORAGE_THEME, "") ||
      (typeof window.matchMedia === "function" &&
       window.matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "warm"),
    filter: "all"
  };

  function t(zh, en) {
    return state.lang === "zh" ? zh : en;
  }

  function logit(p) {
    const clamped = Math.min(0.999999, Math.max(0.000001, p));
    return Math.log(clamped / (1 - clamped));
  }

  function fmtPct(v, digits) {
    const d = digits === undefined ? 1 : digits;
    return (v * 100).toFixed(d) + "%";
  }

  function applyTheme(theme, remember) {
    state.theme = theme;
    if (remember) safeSet(STORAGE_THEME, theme);
    document.documentElement.setAttribute("data-paper-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.textContent =
        theme === "warm"
          ? t("夜读模式", "Ink Mode")
          : t("纸本模式", "Paper Mode");
    }
  }

  function applyLanguage(lang) {
    state.lang = lang;
    safeSet(STORAGE_LANG, lang);
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang === "zh" ? "zh-CN" : "en");

    document.querySelectorAll("[data-zh][data-en]").forEach(function (el) {
      if (el.id === "theme-toggle") return;
      if (el.hasAttribute("data-toggle-archive")) {
        const row = el.closest(".archive-row");
        const detail = row ? row.querySelector(".archive-detail") : null;
        if (detail && detail.classList.contains("is-open")) {
          el.textContent = t("收起", "Close");
          return;
        }
      }
      el.textContent = lang === "zh" ? el.dataset.zh : el.dataset.en;
    });

    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) {
      langBtn.textContent = lang === "zh" ? "EN / 中文" : "中文 / EN";
    }

    applyTheme(state.theme);
    window.dispatchEvent(
      new CustomEvent("ap:change", {
        detail: { lang: state.lang, theme: state.theme }
      })
    );
  }

  function applyFilter(cat) {
    const rows = document.querySelectorAll("[data-category]");
    if (!rows.length) return;

    const valid = cat === "ai" || cat === "prob" || cat === "design" ? cat : "all";
    state.filter = valid;

    document.querySelectorAll(".filter-pill").forEach(function (pill) {
      pill.classList.toggle("is-active", pill.dataset.filter === valid);
    });

    let visible = 0;
    rows.forEach(function (item) {
      const show = valid === "all" || item.dataset.category === valid;
      item.classList.toggle("is-hidden", !show);
      if (show) visible += 1;
    });

    const counter = document.getElementById("visible-count");
    if (counter) {
      counter.textContent = visible + " / " + rows.length;
    }
  }

  function syncFilterFromHash() {
    const h = window.location.hash.replace("#", "").trim();
    if (h === "ai" || h === "prob" || h === "design" || h === "all") {
      applyFilter(h);
    }
  }

  function bindArchiveDrawers() {
    document.querySelectorAll("[data-toggle-archive]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const row = btn.closest(".archive-row");
        const detail = row ? row.querySelector(".archive-detail") : null;
        if (!detail) return;
        const open = detail.classList.toggle("is-open");
        btn.textContent = open
          ? t("收起", "Close")
          : t(btn.dataset.zh, btn.dataset.en);
      });
    });
  }

  function initScrollReveal() {
    const targets = document.querySelectorAll(".reveal-up, .reveal-rule");
    if (!targets.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver !== "function") {
      targets.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    document.documentElement.classList.add("js-motion");

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initHeroParallax() {
    const svg = document.getElementById("hero-svg");
    if (!svg || prefersReducedMotion()) return;

    const layers = Array.prototype.slice.call(svg.querySelectorAll("[data-depth]"));
    if (!layers.length) return;

    let targetX = 0, targetY = 0;
    let curX = 0, curY = 0;
    let rafId = null;

    function tick() {
      curX += (targetX - curX) * 0.09;
      curY += (targetY - curY) * 0.09;

      layers.forEach(function (g) {
        const depth = parseFloat(g.dataset.depth) || 1;
        const dx = (curX * depth * 1.8).toFixed(2);
        const dy = (curY * depth * 1.8).toFixed(2);
        g.setAttribute("transform", "translate(" + dx + " " + dy + ")");
      });

      if (Math.abs(targetX - curX) > 0.005 || Math.abs(targetY - curY) > 0.005) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function wake() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    svg.addEventListener("pointermove", function (e) {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      wake();
    });

    svg.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
      wake();
    });
  }

  /* ------------------------------------------------------------------
     站点数据渲染（site-data.js）：论文链接 / BibTeX / 简历等 / 近期动态
     ------------------------------------------------------------------ */
  const BASE = (function () {
    const s = document.currentScript && document.currentScript.getAttribute("src");
    return s ? s.replace(/shared\.js.*$/, "") : "";
  })();

  function resolveUrl(url) {
    if (!url) return "";
    return /^(https?:|mailto:|\/|#)/.test(url) ? url : BASE + url;
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function bilingual(node, zh, en) {
    node.setAttribute("data-zh", zh);
    node.setAttribute("data-en", en);
    node.textContent = zh;
    return node;
  }

  function linkChip(href, zh, en) {
    const a = bilingual(el("a", "paper-chip"), zh, en);
    a.href = href;
    if (/^https?:/.test(href)) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    return a;
  }

  function copyText(text, done) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () {});
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (_) { /* ignore */ }
    document.body.removeChild(ta);
  }

  function renderPaperLinks(data) {
    document.querySelectorAll("[data-paper-links]").forEach(function (box) {
      const p = data.papers && data.papers[box.dataset.paperLinks];
      if (!p) return;
      box.innerHTML = "";

      if (p.pdf) box.appendChild(linkChip(resolveUrl(p.pdf), "PDF", "PDF"));
      if (p.arxiv) box.appendChild(linkChip("https://arxiv.org/abs/" + p.arxiv, "arXiv", "arXiv"));
      if (p.doi) {
        const zen = /zenodo/i.test(p.doi);
        box.appendChild(linkChip("https://doi.org/" + p.doi, zen ? "Zenodo" : "DOI", zen ? "Zenodo" : "DOI"));
      }
      if (p.code && !box.hasAttribute("data-no-code")) {
        box.appendChild(linkChip(p.code, "代码", "Code"));
      }

      if (p.bibtex) {
        const btn = el("button", "paper-chip is-button", "BibTeX");
        btn.type = "button";
        btn.setAttribute("aria-expanded", "false");

        const panel = el("div", "cite-panel");
        panel.hidden = true;
        const pre = el("pre", "cite-code font-mono", p.bibtex);
        const copy = bilingual(el("button", "cite-copy"), "复制", "Copy");
        copy.type = "button";
        copy.addEventListener("click", function () {
          copyText(p.bibtex, function () {
            copy.textContent = t("已复制 ✓", "Copied ✓");
            setTimeout(function () {
              copy.textContent = t(copy.dataset.zh, copy.dataset.en);
            }, 1600);
          });
        });
        panel.appendChild(copy);
        panel.appendChild(pre);

        btn.addEventListener("click", function () {
          panel.hidden = !panel.hidden;
          btn.setAttribute("aria-expanded", String(!panel.hidden));
          btn.classList.toggle("is-open", !panel.hidden);
        });

        box.appendChild(btn);
        box.insertAdjacentElement("afterend", panel);
      }

      box.hidden = !box.children.length;
    });
  }

  function renderProfileLinks(data) {
    const prof = data.profile || {};
    document.querySelectorAll("[data-profile-link]").forEach(function (a) {
      const key = a.dataset.profileLink;
      let url = prof[key];
      if (key === "orcid" && url && !/^https?:/.test(url)) url = "https://orcid.org/" + url;
      if (key === "email" && url) url = "mailto:" + url;
      if (url) {
        a.href = resolveUrl(url);
        a.hidden = false;
      } else {
        a.hidden = true;
      }
    });
  }

  function renderNews(data) {
    const list = data.news || [];
    document.querySelectorAll("[data-news]").forEach(function (ul) {
      const limit = parseInt(ul.dataset.news, 10) || list.length;
      ul.innerHTML = "";
      list.slice(0, limit).forEach(function (item) {
        const li = el("li", "news-item");
        const date = el("span", "news-date font-mono", item.date);
        if (item.date.indexOf("?") !== -1) date.classList.add("is-draft");
        li.appendChild(date);
        li.appendChild(bilingual(el("span", "news-text"), item.zh, item.en));
        ul.appendChild(li);
      });
    });
  }

  function renderSiteData() {
    const data = window.SITE_DATA;
    if (!data) return;
    renderPaperLinks(data);
    renderProfileLinks(data);
    renderNews(data);
  }

  window.APSite = {
    getLang: function () {
      return state.lang;
    },
    getTheme: function () {
      return state.theme;
    },
    t: t,
    fmtPct: fmtPct,
    logit: logit,
    prefersReducedMotion: prefersReducedMotion
  };

  function init() {
    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        applyLanguage(state.lang === "zh" ? "en" : "zh");
      });
    }

    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        applyTheme(state.theme === "warm" ? "ink" : "warm", true);
      });
    }

    document.querySelectorAll(".filter-pill").forEach(function (pill) {
      pill.addEventListener("click", function () {
        const next = pill.dataset.filter;
        applyFilter(next);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", next === "all" ? window.location.pathname : "#" + next);
        }
      });
    });

    window.addEventListener("hashchange", syncFilterFromHash);

    renderSiteData();
    bindArchiveDrawers();
    applyFilter("all");
    syncFilterFromHash();
    applyLanguage(state.lang);
    initScrollReveal();
    initHeroParallax();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
