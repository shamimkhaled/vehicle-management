'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Clean up any stale PWA cache from earlier sessions
    if ('caches' in window) {
      caches.keys().then((cacheNames) => {
        cacheNames.forEach((name) => {
          if (name !== 'garagehub-pwa-v6') {
            console.log('[PWA] Deleting outdated cache:', name);
            caches.delete(name);
          }
        });
      });
    }

    // 2. Register fresh Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('[PWA] ServiceWorker active with scope:', reg.scope);
          // Ensure immediate update
          reg.update();
        })
        .catch((err) => {
          console.warn('[PWA] ServiceWorker registration error:', err);
        });
    }
  }, []);

  return null;
}
