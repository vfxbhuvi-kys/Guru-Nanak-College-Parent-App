import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

interface StandaloneNavigator extends Navigator {
  standalone?: boolean;
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as StandaloneNavigator).standalone === true
  );
}

function detectIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

/** Keeps the browser/status-bar theme-color aligned with the in-app theme toggle. */
export function syncThemeColor(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const dark =
    theme === 'dark' ||
    (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const color = dark ? '#000000' : '#f6f6f6';
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    document.head.appendChild(meta);
    return;
  }
  metas.forEach((meta) => {
    const el = meta as HTMLMetaElement;
    if (theme === 'auto') {
      if (el.media.includes('dark')) el.content = '#000000';
      else if (el.media.includes('light')) el.content = '#f6f6f6';
      else el.content = color;
    } else {
      el.content = color;
    }
  });
}

/**
 * Registers the service worker in production and notifies the UI when a new
 * version is waiting so the user can reload cleanly.
 */
export function registerServiceWorker(onUpdate: (applyUpdate: () => void) => void): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !import.meta.env.PROD) {
    return () => {};
  }

  let refreshing = false;
  const onControllerChange = () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

  let reg: ServiceWorkerRegistration | undefined;

  const notifyWaiting = (worker: ServiceWorker) => {
    onUpdate(() => {
      worker.postMessage({ type: 'SKIP_WAITING' });
    });
  };

  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        reg = registration;
        if (registration.waiting && navigator.serviceWorker.controller) {
          notifyWaiting(registration.waiting);
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyWaiting(installing);
            }
          });
        });
      })
      .catch(() => undefined);
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      reg?.update().catch(() => undefined);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('load', register);
  };
}

export interface PwaInstallState {
  canInstall: boolean;
  isIosHint: boolean;
  installed: boolean;
  promptInstall: () => Promise<boolean>;
}

/** Tracks installability (`beforeinstallprompt`), installed state, and iOS hint. */
export function usePwaInstall(): PwaInstallState {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isStandaloneMode());

  useEffect(() => {
    const mediaQueries = [
      window.matchMedia('(display-mode: fullscreen)'),
      window.matchMedia('(display-mode: standalone)'),
    ];
    const onDisplayChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setInstalled(true);
        setDeferredPrompt(null);
      }
    };
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    mediaQueries.forEach((mq) => mq.addEventListener('change', onDisplayChange));
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      mediaQueries.forEach((mq) => mq.removeEventListener('change', onDisplayChange));
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function promptInstall(): Promise<boolean> {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setInstalled(true);
      return true;
    }
    return false;
  }

  return {
    canInstall: !installed && deferredPrompt !== null,
    isIosHint: !installed && deferredPrompt === null && detectIosSafari(),
    installed,
    promptInstall,
  };
}
