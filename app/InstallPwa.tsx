"use client";
import { useEffect, useState } from "react";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallPwa() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const coarse = window.matchMedia("(pointer: coarse)");
    const updateDisplay = () => setStandalone(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const updateMobile = () => setMobile(coarse.matches);
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const installed = () => { setStandalone(true); setPrompt(null); setShowHelp(false); };
    updateDisplay(); updateMobile();
    display.addEventListener("change", updateDisplay);
    coarse.addEventListener("change", updateMobile);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installed);
    // Never register in development. No game asset precaching or CacheStorage:
    // new deployments cannot be hidden behind stale service-worker game bundles.
    if (process.env.NODE_ENV === "production" && window.isSecureContext && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        // The game remains available as an ordinary webpage if registration fails.
      });
    }
    return () => {
      display.removeEventListener("change", updateDisplay);
      coarse.removeEventListener("change", updateMobile);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  if (standalone || (!prompt && !mobile)) return null;
  async function install() {
    if (!prompt) { setShowHelp(value => !value); return; }
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setShowHelp(false);
      // A Chromium prompt can be used only once; use browser menu afterwards.
      setPrompt(null);
    } catch { setPrompt(null); setShowHelp(true); }
  }
  return <div className="pwa-install">
    <button type="button" className="pwa-install-button" onClick={install}
      aria-expanded={prompt ? undefined : showHelp}>＋ Install Chess Arena</button>
    {showHelp && <p role="status" className="pwa-install-help">Open your browser menu → Install app / Add to Home screen. Installation requires a secure HTTPS address. Landscape recommended.</p>}
  </div>;
}
