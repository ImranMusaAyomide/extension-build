// Background service worker — proxies requests to the secure edge function.
// The API key lives on the server; the extension only knows the public function URL.

const SUMMARIZE_ENDPOINT = "https://axiadtpmmbjriwmacmun.supabase.co/functions/v1/summarize";

// Simple in-memory rate limit: max 10 requests per minute
const rateWindow = [];
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;

function rateLimitOk() {
  const now = Date.now();
  while (rateWindow.length && now - rateWindow[0] > RATE_WINDOW_MS) rateWindow.shift();
  if (rateWindow.length >= RATE_LIMIT) return false;
  rateWindow.push(now);
  return true;
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "SUMMARIZE") return false;

  (async () => {
    try {
      // Validate input
      const { content, title, mode } = msg.payload || {};
      if (typeof content !== "string" || content.length < 50) {
        sendResponse({ ok: false, error: "Content too short to summarize." });
        return;
      }
      if (!rateLimitOk()) {
        sendResponse({ ok: false, error: "Too many requests — please wait a moment." });
        return;
      }

      const res = await fetch(SUMMARIZE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.slice(0, 20000),
          title: (title || "").slice(0, 300),
          mode: mode === "brief" ? "brief" : "full",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sendResponse({ ok: false, error: data.error || `Server error (${res.status})` });
        return;
      }
      sendResponse({ ok: true, summary: data.summary });
    } catch (e) {
      console.error("background summarize error", e);
      sendResponse({ ok: false, error: e?.message || "Network error" });
    }
  })();

  return true; // keep message channel open for async sendResponse
});
