import { useState } from "react";
import { Download, Sparkles, Shield, Zap, MousePointerClick, Code2, Brain, FileText, Highlighter, Copy, Moon, Cog } from "lucide-react";

const features = [
  { icon: Brain, title: "Smart extraction", desc: "Heuristic scoring picks the real article and skips nav, ads, sidebars." },
  { icon: FileText, title: "Structured output", desc: "Bullets, key insights, and reading-time — guaranteed via AI tool calling." },
  { icon: Highlighter, title: "In-page highlights", desc: "Important phrases get marked right on the live page." },
  { icon: Shield, title: "Zero exposed secrets", desc: "All AI calls go through a secure edge function. No keys in the client." },
  { icon: Zap, title: "Per-URL cache", desc: "chrome.storage caches summaries so you don't pay twice for the same page." },
  { icon: Cog, title: "Manifest V3", desc: "Service worker, minimal permissions, modern Chrome architecture." },
];

const steps = [
  { n: "1", title: "Download the ZIP", desc: "Grab the packaged extension below." },
  { n: "2", title: "Unzip the file", desc: "Extract it to any folder you'll keep around." },
  { n: "3", title: "Open chrome://extensions", desc: "Works in Chrome, Edge, Brave, Arc, Opera." },
  { n: "4", title: "Enable Developer mode", desc: "Toggle in the top-right of the extensions page." },
  { n: "5", title: "Load unpacked", desc: "Pick the unzipped folder. Pin the icon and start summarizing." },
];

const Index = () => {
  const [downloading, setDownloading] = useState(false);

  const downloadZip = () => {
    setDownloading(true);
    fetch("/ai-page-summarizer.zip")
      .then((res) => {
        if (!res.ok) throw new Error(`Download failed: ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "ai-page-summarizer.zip";
        a.click();
        URL.revokeObjectURL(a.href);
      })
      .catch((err) => alert(err.message))
      .finally(() => setDownloading(false));
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <header className="relative overflow-hidden border-b border-border">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(at 20% 0%, hsl(270 95% 75% / 0.4) 0px, transparent 50%), radial-gradient(at 80% 100%, hsl(330 90% 70% / 0.3) 0px, transparent 50%)",
          }}
        />
        <div className="relative max-w-5xl mx-auto px-6 py-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground mb-6">
            <Sparkles className="w-3 h-3" />
            Chrome Extension · Manifest V3
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-5">
            AI Page Summarizer
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mb-8">
            Click once. Get a structured summary of any web page — bullet points, key insights,
            estimated reading time, and optional in-page highlights. No API keys to configure.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={downloadZip}
              disabled={downloading}
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {downloading ? "Preparing…" : "Download Extension (.zip)"}
            </button>
            <a
              href="#install"
              className="inline-flex items-center gap-2 border border-border px-6 py-3 rounded-lg font-semibold hover:bg-card transition"
            >
              <MousePointerClick className="w-4 h-4" />
              Install instructions
            </a>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-bold mb-2">What's inside</h2>
        <p className="text-muted-foreground mb-10">Built to the spec — minimal permissions, clean architecture, real UX polish.</p>
        <div className="grid md:grid-cols-3 gap-4">
          {features.map((f) => (
            <div key={f.title} className="border border-border rounded-xl p-5 bg-card hover:border-primary/40 transition">
              <f.icon className="w-5 h-5 mb-3 text-primary" />
              <h3 className="font-semibold mb-1">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Install */}
      <section id="install" className="max-w-5xl mx-auto px-6 py-16 border-t border-border">
        <h2 className="text-2xl font-bold mb-2">Install in 30 seconds</h2>
        <p className="text-muted-foreground mb-10">Works in any Chromium browser: Chrome, Edge, Brave, Arc, Opera.</p>
        <ol className="space-y-4">
          {steps.map((s) => (
            <li key={s.n} className="flex gap-4 border border-border rounded-xl p-5 bg-card">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground grid place-items-center font-bold text-sm shrink-0">
                {s.n}
              </div>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <button
            onClick={downloadZip}
            disabled={downloading}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {downloading ? "Preparing…" : "Download .zip"}
          </button>
        </div>
      </section>

      {/* Architecture */}
      <section className="max-w-5xl mx-auto px-6 py-16 border-t border-border">
        <h2 className="text-2xl font-bold mb-2">Architecture</h2>
        <p className="text-muted-foreground mb-8">Popup → background worker → secure edge function → AI gateway.</p>
        <pre className="text-xs md:text-sm bg-card border border-border rounded-xl p-5 overflow-x-auto font-mono">
{`┌──────────┐    sendMessage    ┌────────────────┐    HTTPS    ┌──────────────┐
│  Popup   │ ────────────────▶ │  Background    │ ──────────▶ │ Edge Function│
│ (UI/UX)  │                   │ Service Worker │             │  (summarize) │
└────┬─────┘ ◀───────────────  │ + rate limit   │ ◀────────── └──────┬───────┘
     │       structured JSON   └────────────────┘                    │
     │ chrome.scripting.executeScript                                ▼
     ▼                                                       ┌──────────────┐
┌──────────────┐                                             │   AI Gateway │
│Content Script│  extracts text + highlights phrases         │ (gemini-2.5) │
└──────────────┘                                             └──────────────┘`}
        </pre>

        <div className="grid md:grid-cols-2 gap-4 mt-8">
          <div className="border border-border rounded-xl p-5 bg-card">
            <Shield className="w-5 h-5 text-primary mb-2" />
            <h3 className="font-semibold mb-1">Security</h3>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
              <li>API key lives only on the server (edge function env var)</li>
              <li>Minimal permissions: <code className="text-xs">activeTab</code>, <code className="text-xs">storage</code>, <code className="text-xs">scripting</code></li>
              <li>Locked-down CSP, no <code className="text-xs">innerHTML</code> with untrusted data</li>
              <li>Message validation + rate limiting in the worker</li>
            </ul>
          </div>
          <div className="border border-border rounded-xl p-5 bg-card">
            <Code2 className="w-5 h-5 text-primary mb-2" />
            <h3 className="font-semibold mb-1">UX features</h3>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
              <li className="flex items-center gap-2"><Moon className="w-3 h-3" /> Light / dark theme toggle</li>
              <li className="flex items-center gap-2"><Copy className="w-3 h-3" /> Copy summary to clipboard</li>
              <li>Brief mode (3-bullet summary)</li>
              <li>Per-URL cache — instant on revisit</li>
              <li>Loading spinner, friendly error states, focus styles</li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        Built with Lovable Cloud · Powered by Lovable AI
      </footer>
    </div>
  );
};

export default Index;
