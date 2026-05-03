# AI Page Summarizer — Chrome Extension

A Manifest V3 Chrome extension that summarizes any web page using AI. It extracts the main article content, sends it to a secure backend (which calls the AI gateway), and displays a structured summary with bullet points, key insights, estimated reading time, and optional in-page highlighting of important phrases.

## Features

- **Manifest V3** service worker architecture
- **Smart extraction** of main article content (heuristic + `<article>`/`<main>` preference)
- **Structured summaries** via AI tool-calling (bullets, insights, reading time, key phrases)
- **In-page highlighting** of important phrases
- **Per-URL caching** in `chrome.storage.local` to prevent duplicate API calls
- **Brief mode** — “Summarize in 3 bullets”
- **Copy to clipboard**, **reset**, **dark/light theme**
- **Loading & error states**, keyboard accessible, visible focus
- **In-memory rate limiting** in the background worker
- **No exposed API key** — all calls proxied through a secure edge function

## Setup

1. Download/unzip the extension folder (or use the `Download Extension` button on the project's preview page).
2. Open `chrome://extensions` in any Chromium-based browser.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `extension/` folder.
5. Pin the extension and click its icon on any article page.

That's it — no API keys to configure, no accounts to create.

## Architecture

```
┌──────────┐    sendMessage    ┌────────────────┐    HTTPS    ┌──────────────┐
│  Popup   │ ────────────────▶ │  Background    │ ──────────▶ │ Edge Function│
│ (UI/UX)  │                   │ Service Worker │             │  (summarize) │
└────┬─────┘ ◀───────────────  │ + rate limit   │ ◀────────── └──────┬───────┘
     │       structured JSON   └────────────────┘                    │
     │ chrome.scripting.executeScript                                ▼
     ▼                                                       ┌──────────────┐
┌──────────────┐                                             │ Lovable AI   │
│ Content Script│  extracts text + highlights phrases        │  Gateway     │
└──────────────┘                                             └──────────────┘
```

### File responsibilities

| File | Role |
|---|---|
| `manifest.json` | MV3 config: minimal permissions (`activeTab`, `storage`, `scripting`), no broad host permissions beyond what's needed to inject the content script. |
| `popup.html/.css/.js` | UI: page info, controls, summary rendering, theme toggle, copy, reset. |
| `background.js` | Service worker: receives messages, validates input, applies rate limiting, calls the edge function. **Only place that talks to the network.** |
| `content.js` | Injected on demand: extracts main content via heuristic scoring, performs in-page highlighting using a `TreeWalker` and `<mark>` wrapping. |
| `supabase/functions/summarize/index.ts` | Edge function: receives content, calls Lovable AI Gateway with a tool-calling schema for guaranteed structured output, returns JSON. |

## AI integration

The extension never calls an AI provider directly. The background service worker `POST`s the extracted page content to a serverless edge function. That function:

1. Reads the API key from a server-side environment variable (`LOVABLE_API_KEY`).
2. Calls the Lovable AI Gateway (`google/gemini-2.5-flash`) with a forced tool call (`return_summary`) so the response is always structured JSON with `bullets`, `insights`, `reading_time_minutes`, and `key_phrases`.
3. Maps gateway errors (429 rate limit, 402 credits) to user-friendly messages.

**Why tool calling?** It eliminates JSON parsing errors and guarantees the schema the popup expects.

## Security decisions

- **No secrets in the client.** The API key lives only in the edge function environment.
- **Minimal permissions.** `activeTab` + `scripting` instead of broad `<all_urls>` content-script injection. The content script is injected only when the user clicks Summarize.
- **CSP locked down.** `script-src 'self'; object-src 'self'` in extension pages.
- **Message validation.** Background worker validates `type`, `content` length, and trims fields before forwarding.
- **Rate limiting.** Both client-side (10 req/min in the worker) and server-side surfacing of gateway 429s.
- **No `innerHTML` with untrusted data.** The popup uses `textContent` everywhere; the content script wraps text nodes via DOM APIs (`<mark>`) — no `innerHTML` injection, preventing XSS.
- **Same-origin extraction.** Content script runs in the page's isolated world; only plain text is sent over the wire.

## Trade-offs

- **Heuristic extraction** instead of a full readability parser — keeps bundle size small and works on most articles, but may underperform on highly custom layouts. A future iteration could embed a trimmed Mozilla Readability build.
- **In-memory rate limit** in the service worker — resets when the worker is unloaded. Sufficient for a personal extension; for a published extension we'd persist counters in `chrome.storage`.
- **Truncation at 20k chars.** Long pages get clipped to keep latency and cost predictable.
- **Highlighting capped at ~400 matches** to avoid jank on huge DOMs.

## Acceptance criteria checklist

- ✅ Installs via Load Unpacked
- ✅ Works on most article pages
- ✅ Extracts meaningful content (article/main + heuristic scoring)
- ✅ Generates summary with bullets, insights, reading time
- ✅ No exposed API keys
- ✅ Clean modular architecture (popup ↔ background ↔ content ↔ edge function)
- ✅ Proper Chrome messaging (`runtime.sendMessage` with async response)
- ✅ Polished UX (loading spinner, errors, dark mode, copy, cache)
- ✅ Minimal permissions, validated messages, no `innerHTML` with user data
