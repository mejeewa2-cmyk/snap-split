import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function framed() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function installed() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

export function PwaChrome() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [hint, setHint] = useState<"ios" | "firefox" | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (framed() || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    if (framed() || installed()) return;
    if (localStorage.getItem("snapsplit.install-hint") === "2") return;
    const ua = navigator.userAgent;
    const apple = /iphone|ipad|ipod/i.test(ua);
    const firefox = /android/i.test(ua) && /firefox/i.test(ua);
    if (apple) setHint("ios");
    if (firefox) setHint("firefox");
    setHidden(!(apple || firefox));
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (hidden) return null;

  return (
    <div className="fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-lg rounded-2xl border border-line bg-surface p-3 shadow-lg">
      <p className="text-sm font-semibold">Install SnapSplit</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        {hint === "ios"
          ? "Delete the old icon. In Safari tap Share, then Add to Home Screen."
          : hint === "firefox"
            ? "There is no Install button. Tap the three dots, then More, then Add app to Home screen. The plain Add to Home screen item keeps the address bar. Delete that old icon first. Use a normal tab, not private browsing."
            : "Delete the old shortcut, then install. The new icon opens with no address bar."}
      </p>
      <div className="mt-3 flex gap-2">
        {prompt && (
          <button
            type="button"
            className="h-10 flex-1 rounded-xl bg-brass text-sm font-semibold text-ink"
            onClick={() => {
              void prompt.prompt();
              setHidden(true);
              localStorage.setItem("snapsplit.install-hint", "2");
            }}
          >
            Install
          </button>
        )}
        <button
          type="button"
          className="h-10 flex-1 rounded-xl bg-raised text-sm font-semibold"
          onClick={() => {
            localStorage.setItem("snapsplit.install-hint", "2");
            setHidden(true);
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
