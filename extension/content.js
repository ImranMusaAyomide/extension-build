// Content script — extracts readable content and handles in-page highlighting.
// Injected on demand from the popup via chrome.scripting.executeScript.

(function () {
  if (window.__aiPageSummarizerInstalled) return;
  window.__aiPageSummarizerInstalled = true;

  const HIGHLIGHT_CLASS = "__ai-page-summarizer-hl";

  // Inject highlight styles once
  const style = document.createElement("style");
  style.textContent = `
    .${HIGHLIGHT_CLASS} {
      background: linear-gradient(120deg, #fde68a 0%, #fcd34d 100%);
      color: #422006 !important;
      padding: 0 2px;
      border-radius: 3px;
      box-shadow: 0 0 0 1px rgba(0,0,0,0.04);
    }
  `;
  document.documentElement.appendChild(style);

  // ----- Extraction -----
  function scoreNode(el) {
    const tag = el.tagName;
    if (!tag) return 0;
    if (["SCRIPT", "STYLE", "NAV", "FOOTER", "HEADER", "ASIDE", "FORM", "NOSCRIPT"].includes(tag)) return -1;
    const text = el.innerText || "";
    const len = text.trim().length;
    let score = len;
    const cls = ((el.className || "") + " " + (el.id || "")).toLowerCase();
    if (/article|content|post|main|story|entry/.test(cls)) score += 500;
    if (/nav|menu|sidebar|footer|header|comment|related|share|promo|ad-/.test(cls)) score -= 500;
    if (tag === "ARTICLE") score += 800;
    if (tag === "MAIN") score += 600;
    return score;
  }

  function extract() {
    // Prefer <article> or <main>
    let candidate = document.querySelector("article") || document.querySelector("main");
    if (!candidate) {
      // Heuristic: pick highest-scoring block-level container
      const blocks = document.querySelectorAll("article, main, section, div");
      let best = null;
      let bestScore = 0;
      blocks.forEach((b) => {
        const s = scoreNode(b);
        if (s > bestScore) { bestScore = s; best = b; }
      });
      candidate = best || document.body;
    }

    // Clone and strip junk
    const clone = candidate.cloneNode(true);
    clone.querySelectorAll("script, style, nav, footer, header, aside, form, noscript, iframe, button").forEach((n) => n.remove());

    let text = (clone.innerText || "").replace(/\s+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    // Limit
    if (text.length > 25000) text = text.slice(0, 25000);
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    return {
      title: document.title,
      text,
      wordCount,
    };
  }

  // ----- Highlighting -----
  function clearHighlights() {
    document.querySelectorAll("." + HIGHLIGHT_CLASS).forEach((el) => {
      const parent = el.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(el.textContent), el);
      parent.normalize();
    });
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightPhrases(phrases) {
    if (!Array.isArray(phrases) || !phrases.length) return;
    clearHighlights();

    const valid = phrases
      .map((p) => (typeof p === "string" ? p.trim() : ""))
      .filter((p) => p.length >= 4 && p.length <= 120);
    if (!valid.length) return;

    const pattern = new RegExp("(" + valid.map(escapeRegExp).join("|") + ")", "gi");

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.nodeName;
        if (["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT"].includes(tag)) return NodeFilter.FILTER_REJECT;
        if (p.classList && p.classList.contains(HIGHLIGHT_CLASS)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const matches = [];
    let n;
    while ((n = walker.nextNode())) {
      if (pattern.test(n.nodeValue)) {
        pattern.lastIndex = 0;
        matches.push(n);
      }
      if (matches.length > 400) break;
    }

    matches.forEach((node) => {
      const frag = document.createDocumentFragment();
      const parts = node.nodeValue.split(pattern);
      parts.forEach((part) => {
        if (!part) return;
        if (pattern.test(part)) {
          pattern.lastIndex = 0;
          const span = document.createElement("mark");
          span.className = HIGHLIGHT_CLASS;
          span.textContent = part;
          frag.appendChild(span);
        } else {
          frag.appendChild(document.createTextNode(part));
        }
        pattern.lastIndex = 0;
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  window.__aiPageSummarizerExtract = extract;
  window.__aiPageSummarizerHighlight = highlightPhrases;
  window.__aiPageSummarizerClear = clearHighlights;
})();
