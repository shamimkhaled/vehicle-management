'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Download, Smartphone, Monitor, Share, MoreVertical, X, CheckCircle2 } from 'lucide-react';
import { usePreferences } from './preferences';

interface PWAInstallContextType {
  isStandalone: boolean;
  canNativePrompt: boolean;
  triggerInstall: () => void;
}

const PWAInstallContext = createContext<PWAInstallContextType>({
  isStandalone: false,
  canNativePrompt: false,
  triggerInstall: () => {},
});

export function PWAInstallProvider({ children }: { children: React.ReactNode }) {
  const { t } = usePreferences();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true;
      setIsStandalone(standalone);
    };

    checkStandalone();
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', checkStandalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      media.removeEventListener?.('change', checkStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    // Fallback for Safari/iOS, Firefox, or browsers where native prompt already fired
    setShowGuideModal(true);
  };

  return (
    <PWAInstallContext.Provider
      value={{
        isStandalone,
        canNativePrompt: Boolean(deferredPrompt),
        triggerInstall,
      }}
    >
      {children}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div
            role="dialog"
            aria-modal="true"
            className="app-surface w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up"
          >
            <div className="px-5 sm:px-6 py-4 app-subtle border-b app-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-main">
                    {t('Install GarageHub BD App', 'GarageHub BD অ্যাপ ইনস্টল করুন')}
                  </h3>
                  <p className="text-xs text-muted">
                    {t(
                      'Install on Android, iPhone/iPad, or Desktop PC',
                      'মোবাইল, ট্যাবলেট বা কম্পিউটারে অ্যাপ হিসেবে ব্যবহার করুন'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl text-muted hover:text-main cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm">
              {/* Android / Chrome */}
              <div className="p-4 rounded-2xl app-subtle space-y-1.5">
                <div className="font-bold text-main flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('Android (Chrome / Edge)', 'অ্যান্ড্রয়েড মোবাইল (Chrome / Edge)')}</span>
                </div>
                <p className="text-sub text-xs leading-relaxed flex items-start gap-1.5">
                  <MoreVertical className="w-4 h-4 shrink-0 text-muted mt-0.5" />
                  <span>
                    {t(
                      'Tap the 3-dots menu (⋮) in the top-right of Chrome, then tap "Install app" or "Add to Home screen".',
                      'ব্রাউজারের উপরের ডানদিকে ৩-ডট (⋮) মেনুতে ট্যাপ করে "Install app" বা "Add to Home screen" সিলেক্ট করুন।'
                    )}
                  </span>
                </p>
              </div>

              {/* iPhone / iPad Safari */}
              <div className="p-4 rounded-2xl app-subtle space-y-1.5">
                <div className="font-bold text-main flex items-center gap-2">
                  <Share className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{t('iPhone & iPad (Safari)', 'আইফোন ও আইপ্যাড (Safari)')}</span>
                </div>
                <p className="text-sub text-xs leading-relaxed">
                  {t(
                    'Tap the Share button at the bottom of Safari, scroll down, and tap "Add to Home Screen".',
                    'সাফারি ব্রাউজারের নিচে Share আইকনে ট্যাপ করে নিচে স্ক্রল করুন এবং "Add to Home Screen" ট্যাপ করুন।'
                  )}
                </p>
              </div>

              {/* Desktop Chrome / Edge */}
              <div className="p-4 rounded-2xl app-subtle space-y-1.5">
                <div className="font-bold text-main flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>{t('Desktop / Laptop (Chrome or Edge)', 'কম্পিউটার বা ল্যাপটপ (Chrome / Edge)')}</span>
                </div>
                <p className="text-sub text-xs leading-relaxed">
                  {t(
                    'Click the Install icon (⊕ or computer monitor icon) on the right side of your browser address bar.',
                    'ব্রাউজারের অ্যাড্রেস বারের ডান পাশে থাকা Install আইকনে (কম্পিউটার বা ডাউনলোড চিহ্ন) ক্লিক করুন।'
                  )}
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('Got It', 'বুঝেছি')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PWAInstallContext.Provider>
  );
}

export function usePWAInstall() {
  return useContext(PWAInstallContext);
}
