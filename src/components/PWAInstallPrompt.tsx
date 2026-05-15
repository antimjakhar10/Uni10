import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export const PWAInstallPrompt = () => {
  const deferredPromptRef = useRef<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const isIOSDevice = /iphone|ipad|ipod/i.test(ua);
    const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|windows phone|mobile/i.test(ua);
    setIsIOS(isIOSDevice);

    // Already installed as standalone — bail out
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone) return;

    // User already dismissed — bail out
    if (localStorage.getItem("pwa_prompt_dismissed") === "true") return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e;    // store in ref — no closure staleness
      setShowPrompt(true);              // show immediately, no interaction gate needed
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // iOS / browsers that never fire beforeinstallprompt
    // Only show fallback for actual mobile devices
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    if (isMobileDevice) {
      fallbackTimer = setTimeout(() => {
        if (!deferredPromptRef.current) {
          setShowPrompt(true);
        }
      }, 3000);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, []); // ← empty deps: runs once, refs handle mutable values

  const handleInstall = async () => {
    if (deferredPromptRef.current) {
      try {
        deferredPromptRef.current.prompt();
        const { outcome } = await deferredPromptRef.current.userChoice;
        if (outcome === "accepted") {
          deferredPromptRef.current = null;
          setShowPrompt(false);
        }
      } catch {
        showManualInstructions();
      }
    } else {
      // iOS or unsupported browser
      isIOS ? showIOSInstructions() : showManualInstructions();
    }
  };

  const showIOSInstructions = () =>
    alert(
      "To install uni10 on iOS:\n\n1. Tap the Share button (↑)\n2. Tap \"Add to Home Screen\"\n3. Tap \"Add\""
    );

  const showManualInstructions = () =>
    alert(
      "To install uni10:\n\nAndroid: tap ⋮ → \"Install app\" or \"Add to Home screen\"\nOther: look for Install in your browser menu"
    );

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("pwa_prompt_dismissed", "true");
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 animate-in slide-in-from-bottom-5">
      <div className="bg-card border border-border rounded-lg shadow-lg p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
            <Download className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-sm mb-1">
              {isIOS ? "Add to Home Screen" : "Install uni10 App"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isIOS
                ? "Tap Share, then 'Add to Home Screen'"
                : "Install for faster access and offline support"}
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleInstall} className="text-xs">
              {isIOS ? "Show How" : "Install"}
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDismiss}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};