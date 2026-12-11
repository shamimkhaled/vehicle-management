'use client';

import React, { useState, useRef } from 'react';
import {
  ShieldCheck,
  Wrench,
  UserCheck,
  KeyRound,
  ArrowRight,
  Layers,
  Lock,
  Smartphone,
  AlertCircle,
  Sun,
  Moon,
  Languages,
  Car,
  History,
  Download,
} from 'lucide-react';
import { api } from '@/lib/api';
import { User, UserRole } from '@/lib/types';
import { usePreferences } from '@/lib/preferences';
import { usePWAInstall } from '@/lib/pwa-install';

interface LandingPageProps {
  onLoginSuccess: (user: User) => void;
  onContinueAsGuest: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginSuccess,
  onContinueAsGuest,
}) => {
  const { theme, toggleTheme, lang, toggleLang, t } = usePreferences();
  const { isStandalone, triggerInstall } = usePWAInstall();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedDemoRole, setSelectedDemoRole] = useState<UserRole>('ADMIN');
  const loginCardRef = useRef<HTMLDivElement>(null);

  const fillDemoCredentials = (role: UserRole) => {
    setSelectedDemoRole(role);
    setError('');
    if (role === 'ADMIN') {
      setUsername('admin');
      setPassword('admin123');
    } else if (role === 'MANAGER') {
      setUsername('manager');
      setPassword('manager123');
    } else if (role === 'MECHANIC') {
      setUsername('mechanic');
      setPassword('mechanic123');
    }
  };

  const focusLoginCard = (role: UserRole) => {
    fillDemoCredentials(role);
    loginCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError(
        t(
          'Please enter both username and password.',
          'অনুগ্রহ করে ইউজারনেম ও পাসওয়ার্ড লিখুন।'
        )
      );
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await api.login(username, password);
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(
        err?.message ||
          t(
            'Invalid credentials or backend offline.',
            'ইউজারনেম বা পাসওয়ার্ড সঠিক নয় অথবা সার্ভার বন্ধ আছে।'
          )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen app-canvas flex flex-col relative overflow-hidden">
      {/* Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between border-b app-border">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 flex items-center justify-center text-white font-black text-base shadow-md">
            GH
          </div>
          <div>
            <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-main block">
              GarageHub BD
            </span>
            <span className="text-xs text-muted block font-medium">
              {t(
                'Vehicle Maintenance & Service History App',
                'গাড়ির সার্ভিস হিস্ট্রি ও ওয়ার্কশপ ম্যানেজমেন্ট অ্যাপ'
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Install PWA Button */}
          {!isStandalone && (
            <button
              type="button"
              onClick={triggerInstall}
              className="h-10 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
              title={t('Install PWA App', 'অ্যাপ ইনস্টল করুন')}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Install App', 'অ্যাপ ইনস্টল')}</span>
            </button>
          )}

          {/* Language Switcher */}
          <button
            type="button"
            onClick={toggleLang}
            className="h-10 px-3 rounded-xl app-surface text-xs font-bold text-main inline-flex items-center gap-1.5 cursor-pointer"
            title={t('Switch to বাংলা', 'Switch to English')}
          >
            <Languages className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            className="h-10 w-10 rounded-xl app-surface text-main inline-flex items-center justify-center cursor-pointer"
            title={theme === 'dark' ? t('Light Mode', 'লাইট মোড') : t('Dark Mode', 'ডার্ক মোড')}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          <button
            type="button"
            onClick={() => focusLoginCard('ADMIN')}
            className="hidden sm:inline-flex h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm items-center gap-1.5 transition-all cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{t('Sign In', 'লগইন')}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Overview */}
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full app-surface text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>
              {t(
                'Smart Workshop Management for Bangladesh',
                'বাংলাদেশের গ্যারেজ ও ফ্লিট ম্যানেজমেন্ট সলিউশন'
              )}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-main leading-tight">
            {t(
              'Easy Vehicle Service History & Workshop Billing',
              'সহজে গাড়ির সার্ভিস হিস্ট্রি ট্র্যাকিং ও ওয়ার্কশপ ম্যানেজমেন্ট'
            )}
          </h1>

          <p className="text-sm sm:text-base text-sub leading-relaxed max-w-2xl mx-auto lg:mx-0">
            {t(
              'Search any vehicle by Bangladesh number plate, last 4 digits, customer phone, or name. Create 7-category job cards, assign mechanics, track payments & dues, and view full service timelines.',
              'গাড়ির নম্বর প্লেট, শেষ ৪ ডিজিট, ফোন নম্বর অথবা নাম দিয়ে মুহূর্তেই গাড়ির পূর্বের সব সার্ভিস হিস্ট্রি দেখুন। ৭টি ক্যাটাগরিতে জব কার্ড তৈরি, মেকানিক অ্যাসাইন এবং বকেয়া হিসাব রাখুন।'
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
            <button
              type="button"
              onClick={() => focusLoginCard('ADMIN')}
              className="h-12 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md inline-flex items-center gap-2 transition-all cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{t('Login to Workshop', 'অ্যাপে প্রবেশ করুন')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="h-12 px-5 app-surface text-main rounded-xl text-sm font-semibold hover:opacity-90 transition-all cursor-pointer"
            >
              {t('Explore Demo Preview', 'ডেমো প্রিভিউ দেখুন')}
            </button>
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="lg:col-span-5" ref={loginCardRef}>
          <div className="w-full max-w-md mx-auto app-surface rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b app-border mb-5">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-main flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('Staff Sign In', 'ইউজার লগইন')}</span>
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {t(
                    'Sign in as Super Admin, Manager, or Mechanic',
                    'সুপার অ্যাডমিন, ম্যানেজার অথবা মেকানিক আইডি দিয়ে লগইন করুন'
                  )}
                </p>
              </div>
            </div>

            {/* Quick Demo Login Buttons */}
            <div className="mb-5 space-y-2">
              <label className="block text-xs font-bold text-sub">
                {t('Quick Demo Roles', 'ডেমো অ্যাকাউন্ট নির্বাচন করুন')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoCredentials('ADMIN')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedDemoRole === 'ADMIN'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'app-subtle text-main'
                  }`}
                >
                  <ShieldCheck
                    className={`w-4 h-4 mb-1 ${
                      selectedDemoRole === 'ADMIN' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                  <span className="block text-xs font-bold">{t('Owner', 'মালিক')}</span>
                  <span
                    className={`block text-[10px] ${
                      selectedDemoRole === 'ADMIN' ? 'text-emerald-100' : 'text-muted'
                    }`}
                  >
                    Super Admin
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => fillDemoCredentials('MANAGER')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedDemoRole === 'MANAGER'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'app-subtle text-main'
                  }`}
                >
                  <UserCheck
                    className={`w-4 h-4 mb-1 ${
                      selectedDemoRole === 'MANAGER' ? 'text-white' : 'text-cyan-600 dark:text-cyan-400'
                    }`}
                  />
                  <span className="block text-xs font-bold">{t('Manager', 'ম্যানেজার')}</span>
                  <span
                    className={`block text-[10px] ${
                      selectedDemoRole === 'MANAGER' ? 'text-emerald-100' : 'text-muted'
                    }`}
                  >
                    Receptionist
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => fillDemoCredentials('MECHANIC')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedDemoRole === 'MECHANIC'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'app-subtle text-main'
                  }`}
                >
                  <Wrench
                    className={`w-4 h-4 mb-1 ${
                      selectedDemoRole === 'MECHANIC' ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  />
                  <span className="block text-xs font-bold">{t('Mechanic', 'মেকানিক')}</span>
                  <span
                    className={`block text-[10px] ${
                      selectedDemoRole === 'MECHANIC' ? 'text-emerald-100' : 'text-muted'
                    }`}
                  >
                    Technician
                  </span>
                </button>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-600 dark:text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-sub mb-1.5">
                  {t('Username', 'ইউজারনেম')}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin / manager / mechanic"
                  className="w-full h-11 app-input rounded-xl px-3.5 text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-sub mb-1.5">
                  {t('Password', 'পাসওয়ার্ড')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 app-input rounded-xl px-3.5 text-sm font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-md inline-flex items-center justify-center gap-2 transition-all cursor-pointer mt-1"
              >
                <KeyRound className="w-4 h-4" />
                <span>
                  {loading
                    ? t('Signing in...', 'লগইন হচ্ছে...')
                    : t('Sign In', 'লগইন করুন')}
                </span>
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* 4 Core SRS Workflow Pillars */}
      <section className="relative z-10 border-t app-border py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-5 rounded-2xl app-surface space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-main">
              {t('BD Plate & 4-Digit Search', 'গাড়ির নম্বর ও ৪ ডিজিট সার্চ')}
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              {t(
                'Find any vehicle instantly by Dhaka Metro plate, last 4 digits, phone, or customer name.',
                'পুরো নম্বর প্লেট, শেষের ৪ ডিজিট, ফোন বা মালিকের নাম লিখলেই গাড়ির তথ্য চলে আসবে।'
              )}
            </p>
          </div>

          <div className="p-5 rounded-2xl app-surface space-y-2">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-main">
              {t('7 Service Categories', '৭টি কাজের ক্যাটাগরি')}
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              {t(
                'Wheel, Glass, Engine, Color, CNG/LPG, Fuel, and Chassis with mechanic & cost tracking.',
                'চাকা, গ্লাস, ইঞ্জিন, রঙ, সিএনজি, ফুয়েল এবং চ্যাসিস ক্যাটাগরিতে জব কার্ড ও বিলিং।'
              )}
            </p>
          </div>

          <div className="p-5 rounded-2xl app-surface space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-main">
              {t('Service History Timeline', 'সার্ভিস হিস্ট্রি টাইমলাইন')}
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              {t(
                'Chronological history of dates, work details, assigned technician, and due bills.',
                'কবে কী কাজ হয়েছে, কোন মেকানিক করেছেন এবং কত বিল বা বকেয়া আছে তার ধারাবাহিক হিসাব।'
              )}
            </p>
          </div>

          <div className="p-5 rounded-2xl app-surface space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-purple-500/12 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-main">
                {t('Role-Based PWA App', 'রোল-ভিত্তিক মোবাইল ও ওয়েব অ্যাপ')}
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                {t(
                  'Dedicated access for Super Admin, Manager, and Mechanic on mobile, tablet, or PC.',
                  'অ্যাডমিন, ম্যানেজার এবং মেকানিকদের জন্য আলাদা লগইন ও মোবাইল-বান্ধব ইন্টারফেস।'
                )}
              </p>
            </div>
            {!isStandalone && (
              <button
                type="button"
                onClick={triggerInstall}
                className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('Install App Now', 'এখনই ইনস্টল করুন')}</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
