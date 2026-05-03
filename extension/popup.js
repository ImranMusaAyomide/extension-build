// Popup script — communicates with background worker and content script.

const $ = (id) => document.getElementById(id);

const els = {
  pageTitle: $("pageTitle"),
  pageUrl: $("pageUrl"),
  summarizeBtn: $("summarizeBtn"),
  resetBtn: $("resetBtn"),
  briefMode: $("briefMode"),
  highlightToggle: $("highlightToggle"),
  status: $("status"),
  output: $("output"),
  bullets: $("bullets"),
  insights: $("insights"),
  phrases: $("phrases"),
  phrasesWrap: $("phrasesWrap"),
  readingTime: $("readingTime"),
  wordCount: $("wordCount"),
  copyBtn: $("copyBtn"),
  themeBtn: $("themeBtn"),
};

let activeTab = null;
let lastSummary = null;

// ---- Theme ----
async function loadTheme() {
  const { theme } = await chrome.storage.local.get("theme");
  document.documentElement.dataset.theme = theme || "light";
}
els.themeBtn.addEventListener("click", async () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  await chrome.storage.local.set({ theme: next });
});

// ---- Helpers ----
function showStatus(msg, { error = false, loading = false } = {}) {
  els.status.hidden = false;
  els.status.classList.toggle("error", error);
  els.status.innerHTML = "";
  if (loading) {
    const sp = document.createElement("div");
    sp.className = "spinner";
    els.status.appendChild(sp);
  }
  const span = document.createElement("span");
  span.textContent = msg;
  els.status.appendChild(span);
}
function hideStatus() { els.status.hidden = true; }

function renderSummary(summary) {
  lastSummary = summary;
  els.bullets.innerHTML = "";
  summary.bullets?.forEach((b) => {
    const li = document.createElement("li");
    li.textContent = b;
    els.bullets.appendChild(li);
  });
  els.insights.innerHTML = "";
  summary.insights?.forEach((b) => {
    const li = document.createElement("li");
    li.textContent = b;
    els.insights.appendChild(li);
  });
  els.phrases.innerHTML = "";
  if (summary.key_phrases?.length) {
    els.phrasesWrap.hidden = false;
    summary.key_phrases.forEach((p) => {
      const t = document.createElement("span");
      t.className = "tag";
      t.textContent = p;
      els.phrases.appendChild(t);
    });
  } else {
    els.phrasesWrap.hidden = true;
  }
  els.readingTime.textContent = `${Math.max(1, Math.round(summary.reading_time_minutes || 1))} min read`;
  els.wordCount.textContent = `${summary.word_count || 0} words`;
  els.output.hidden = false;
}

function clearOutput() {
  els.output.hidden = true;
  els.bullets.innerHTML = "";
  els.insights.innerHTML = "";
  els.phrases.innerHTML = "";
  lastSummary = null;
  hideStatus();
}

// ---- Init ----
async function init() {
  await loadTheme();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab;
  if (!tab) {
    showStatus("No active tab found.", { error: true });
    els.summarizeBtn.disabled = true;
    return;
  }
  els.pageTitle.textContent = tab.title || "Untitled page";
  els.pageUrl.textContent = tab.url || "";

  // Restore cached summary for this URL
  const cacheKey = `summary:${tab.url}`;
  const cached = (await chrome.storage.local.get(cacheKey))[cacheKey];
  if (cached) {
    renderSummary(cached);
    showStatus("Showing cached summary. Click Summarize to refresh.");
  }
}
init();

// ---- Summarize ----
els.summarizeBtn.addEventListener("click", async () => {
  if (!activeTab) return;
  const url = activeTab.url || "";
  if (!/^https?:/.test(url)) {
    showStatus("Cannot summarize this page (not a regular web page).", { error: true });
    return;
  }
  els.summarizeBtn.disabled = true;
  clearOutput();
  showStatus("Extracting page content…", { loading: true });

  try {
    // Inject content script and request extraction
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId: activeTab.id },
      files: ["content.js"],
    }).then(() =>
      chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => window.__aiPageSummarizerExtract && window.__aiPageSummarizerExtract(),
      })
    );

    if (!result || !result.text || result.text.length < 80) {
      throw new Error("Could not extract enough readable content from this page.");
    }

    showStatus("Summarizing with AI…", { loading: true });

    const briefMode = els.briefMode.checked;
    const response = await chrome.runtime.sendMessage({
      type: "SUMMARIZE",
      payload: {
        title: result.title || activeTab.title,
        content: result.text,
        url,
        mode: briefMode ? "brief" : "full",
      },
    });

    if (!response?.ok) throw new Error(response?.error || "Failed to summarize");

    const summary = { ...response.summary, word_count: result.wordCount };
    renderSummary(summary);
    hideStatus();

    // Cache by URL
    await chrome.storage.local.set({ [`summary:${url}`]: summary });

    // Optional: highlight on page
    if (els.highlightToggle.checked && summary.key_phrases?.length) {
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: (phrases) => window.__aiPageSummarizerHighlight && window.__aiPageSummarizerHighlight(phrases),
        args: [summary.key_phrases],
      });
    }
  } catch (e) {
    console.error(e);
    showStatus(e.message || "Something went wrong", { error: true });
  } finally {
    els.summarizeBtn.disabled = false;
  }
});

// ---- Reset ----
els.resetBtn.addEventListener("click", async () => {
  clearOutput();
  if (activeTab?.url) {
    await chrome.storage.local.remove(`summary:${activeTab.url}`);
    // Remove highlights
    try {
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => window.__aiPageSummarizerClear && window.__aiPageSummarizerClear(),
      });
    } catch {}
  }
});

// ---- Copy ----
els.copyBtn.addEventListener("click", async () => {
  if (!lastSummary) return;
  const txt = [
    "Summary:",
    ...lastSummary.bullets.map((b) => `• ${b}`),
    "",
    "Key insights:",
    ...lastSummary.insights.map((b) => `• ${b}`),
    "",
    `Reading time: ~${Math.round(lastSummary.reading_time_minutes)} min`,
  ].join("\n");
  await navigator.clipboard.writeText(txt);
  els.copyBtn.textContent = "Copied!";
  setTimeout(() => (els.copyBtn.textContent = "Copy"), 1200);
});
