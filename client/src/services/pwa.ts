import { useState, useEffect, useCallback } from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PlatformDetection {
  isIOS: boolean;
  isMac: boolean;
  isSafari: boolean;
  isMacSafari: boolean;
  isIOSSafari: boolean;
  isStandalone: boolean;
}

export type PWAGuidePlatform = "safari-ios" | "safari-mac" | "general";

/**
 * Detecta de forma exhaustiva el entorno del usuario:
 * - iPhone / iPad (incluso iPadOS con cabecera MacIntel y multitouch)
 * - Mac (macOS)
 * - Safari (iOS y macOS)
 * - Modo independiente (Standalone / PWA activa)
 */
export function detectPlatform(): PlatformDetection {
  if (typeof window === "undefined" || !window.navigator) {
    return {
      isIOS: false,
      isMac: false,
      isSafari: false,
      isMacSafari: false,
      isIOSSafari: false,
      isStandalone: false,
    };
  }

  const ua = window.navigator.userAgent.toLowerCase();
  const nav = window.navigator as unknown as {
    maxTouchPoints?: number;
    standalone?: boolean;
    MSStream?: unknown;
  };

  // iOS: iPhone, iPod o iPad moderno (que se identifica como MacIntel con touch > 1)
  const isIOS =
    (/iphone|ipad|ipod/.test(ua) || (window.navigator.platform === "MacIntel" && (nav.maxTouchPoints || 0) > 1)) &&
    !nav.MSStream;

  // macOS de escritorio
  const isMac = /macintosh|mac os x/.test(ua) && !isIOS;

  // Safari (excluyendo Chrome, Edge, Opera, Firefox en Mac/iOS)
  const isSafari =
    /safari/.test(ua) &&
    !/chrome|crios|crmo|edg|edge|opr|opera|firefox|fxios/.test(ua);

  const isMacSafari = isMac && isSafari;
  const isIOSSafari = isIOS && isSafari;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true ||
    document.referrer.includes("android-app://");

  return {
    isIOS,
    isMac,
    isSafari,
    isMacSafari,
    isIOSSafari,
    isStandalone,
  };
}

// Singleton state to avoid duplicate listeners across re-renders and sync modals across components
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let waitingServiceWorker: ServiceWorker | null = null;
let globalShowInstallGuide: boolean = false;
let globalGuidePlatform: PWAGuidePlatform = "general";
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  // Capturar evento de instalación nativo (Chrome, Edge, Android)
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  // Escuchar cuando la app ya fue instalada
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    globalShowInstallGuide = false;
    notifyListeners();
  });

  // Escuchar eventos de actualización de Service Worker
  window.addEventListener("workos-sw-update", ((e: CustomEvent<ServiceWorker>) => {
    waitingServiceWorker = e.detail;
    notifyListeners();
  }) as EventListener);
}

export function usePWA() {
  const [platform, setPlatform] = useState<PlatformDetection>(() => detectPlatform());
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return navigator.onLine;
  });

  const [isInstallable, setIsInstallable] = useState<boolean>(() => {
    const p = detectPlatform();
    return !!deferredPrompt || !p.isStandalone;
  });

  const [hasUpdate, setHasUpdate] = useState<boolean>(() => !!waitingServiceWorker);
  const [showInstallGuide, setShowInstallGuideState] = useState<boolean>(() => globalShowInstallGuide);
  const [guidePlatform, setGuidePlatformState] = useState<PWAGuidePlatform>(() => globalGuidePlatform);

  useEffect(() => {
    const handleStateSync = () => {
      const p = detectPlatform();
      setPlatform(p);
      setIsInstallable(!!deferredPrompt || (!p.isStandalone && (p.isSafari || p.isIOS || p.isMac)));
      setHasUpdate(!!waitingServiceWorker);
      setShowInstallGuideState(globalShowInstallGuide);
      setGuidePlatformState(globalGuidePlatform);
    };

    listeners.add(handleStateSync);

    // Detección reactiva de display-mode
    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayChange = (e: MediaQueryListEvent) => {
      setPlatform((prev) => ({ ...prev, isStandalone: e.matches }));
      setIsInstallable(!e.matches);
    };
    mediaQuery.addEventListener("change", handleDisplayChange);

    // Conectividad
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      listeners.delete(handleStateSync);
      mediaQuery.removeEventListener("change", handleDisplayChange);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const setShowInstallGuide = useCallback((show: boolean, targetPlatform?: PWAGuidePlatform) => {
    globalShowInstallGuide = show;
    if (targetPlatform) {
      globalGuidePlatform = targetPlatform;
    } else if (show) {
      const p = detectPlatform();
      if (p.isMacSafari) globalGuidePlatform = "safari-mac";
      else if (p.isIOS || p.isSafari) globalGuidePlatform = "safari-ios";
      else globalGuidePlatform = "general";
    }
    notifyListeners();
  }, []);

  const openSafariGuide = useCallback((target: "ios" | "mac" | "auto" = "auto") => {
    let plat: PWAGuidePlatform = "safari-ios";
    if (target === "mac") {
      plat = "safari-mac";
    } else if (target === "ios") {
      plat = "safari-ios";
    } else {
      const p = detectPlatform();
      plat = p.isMacSafari ? "safari-mac" : "safari-ios";
    }
    globalShowInstallGuide = true;
    globalGuidePlatform = plat;
    notifyListeners();
  }, []);

  const installPrompt = useCallback(async (): Promise<boolean> => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        deferredPrompt = null;
        globalShowInstallGuide = false;
        notifyListeners();
        return true;
      }
      return false;
    }

    // Si no hay prompt nativo pero es Safari o dispositivo Apple/iOS/Mac, mostrar guía HUD
    const p = detectPlatform();
    if (p.isMacSafari) {
      setShowInstallGuide(true, "safari-mac");
    } else if (p.isIOS || p.isSafari) {
      setShowInstallGuide(true, "safari-ios");
    } else {
      setShowInstallGuide(true, "general");
    }
    return false;
  }, [setShowInstallGuide]);

  const applyUpdate = useCallback(() => {
    if (waitingServiceWorker) {
      waitingServiceWorker.postMessage({ type: "SKIP_WAITING" });
    }
  }, []);

  return {
    isInstallable,
    hasNativePrompt: !!deferredPrompt,
    isStandalone: platform.isStandalone,
    isIOS: platform.isIOS,
    isMac: platform.isMac,
    isSafari: platform.isSafari,
    isMacSafari: platform.isMacSafari,
    isIOSSafari: platform.isIOSSafari,
    isOnline,
    hasUpdate,
    showInstallGuide,
    guidePlatform,
    setShowInstallGuide,
    openSafariGuide,
    installPrompt,
    applyUpdate,
  };
}
