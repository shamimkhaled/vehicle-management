'use client';

import React, { useState, useEffect } from 'react';
import { Keyboard, Check } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

const METRO_ZONES = [
  'DHAKA METRO',
  'CHATTO METRO',
  'SYLHET METRO',
  'RAJ METRO',
  'KHULNA METRO',
  'BARISHAL METRO',
  'RANGPUR METRO',
  'COMILLA',
  'BOGURA',
];

const SERIES_LETTERS = [
  { code: 'GA', bn: 'গ' },
  { code: 'GHA', bn: 'ঘ' },
  { code: 'KHA', bn: 'খ' },
  { code: 'CHA', bn: 'চ' },
  { code: 'BHA', bn: 'ভ' },
  { code: 'HA', bn: 'হ' },
  { code: 'LA', bn: 'ল' },
  { code: 'MA', bn: 'ম' },
  { code: 'NA', bn: 'ন' },
  { code: 'TA', bn: 'ত' },
  { code: 'DA', bn: 'দ' },
];

const QUICK_CLASSES = ['11', '13', '15', '17', '19', '21', '33', '53'];

interface PlatePickerProps {
  value: string;
  onChange: (plate: string) => void;
  onEnter?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export const BangladeshPlatePicker: React.FC<PlatePickerProps> = ({
  value,
  onChange,
  onEnter,
  inputRef,
}) => {
  const { t } = usePreferences();
  const [showHelper, setShowHelper] = useState(false);
  const [metro, setMetro] = useState('DHAKA METRO');
  const [series, setSeries] = useState('GA');
  const [classNum, setClassNum] = useState('15');
  const [lastDigits, setLastDigits] = useState('');

  useEffect(() => {
    if (value) {
      const parts = value.split('-');
      if (parts.length >= 4) {
        setMetro(parts[0]);
        setSeries(parts[1]);
        setClassNum(parts[2]);
        setLastDigits(parts[3]);
      }
    }
  }, []);

  const applyHelperPlate = (m: string, s: string, c: string, d: string) => {
    const cleanDigits = d ? d.padStart(4, '0').slice(-4) : '';
    const formatted = cleanDigits ? `${m}-${s}-${c}-${cleanDigits}` : `${m}-${s}-${c}-`;
    onChange(formatted);
  };

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1 flex items-center">
          <div className="absolute left-3.5 flex items-center pointer-events-none">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
              BD
            </span>
          </div>
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onEnter) onEnter();
            }}
            placeholder={t(
              'Search by Plate or last four digit or phone or name',
              'গাড়ির নম্বর, শেষ ৪ ডিজিট, ফোন নম্বর অথবা নাম দিয়ে সার্চ করুন'
            )}
            aria-label={t(
              'Search by Plate or last four digit or phone or name',
              'গাড়ির নম্বর, শেষ ৪ ডিজিট, ফোন নম্বর অথবা নাম দিয়ে সার্চ করুন'
            )}
            className="w-full h-12 pl-14 pr-4 app-input rounded-xl font-mono text-sm sm:text-base placeholder:font-sans transition-all"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowHelper(!showHelper)}
          aria-expanded={showHelper}
          className={`h-12 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer ${
            showHelper
              ? 'bg-emerald-600 text-white shadow-sm font-bold'
              : 'app-subtle text-main hover:opacity-90'
          }`}
        >
          <Keyboard className="w-4 h-4" />
          <span>{t('Plate Keypad', 'প্লেট কিপ্যাড')}</span>
        </button>
      </div>

      {showHelper && (
        <div className="p-4 sm:p-5 app-subtle rounded-2xl space-y-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b app-border">
            <div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 block">
                {t('Bangladesh License Plate Builder', 'বাংলাদেশ গাড়ির নম্বর প্লেট বিল্ডার')}
              </span>
              <span className="text-xs text-muted">
                {t(
                  'Select metro zone, series letter, and 4-digit number',
                  'মেট্রো, সিরিজ অক্ষর এবং ৪ ডিজিট নম্বর নির্বাচন করুন'
                )}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white shadow-sm">
              <span className="w-2 h-2 rounded-full bg-rose-300" />
              <span className="font-mono font-bold text-xs sm:text-sm tracking-wider">
                {`${metro}-${series}-${classNum || 'XX'}-${(lastDigits || 'XXXX').padStart(4, 'X')}`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-xs font-semibold text-sub">
                {t('1. Metro / District', '১. মেট্রো / জেলা')}
              </label>
              <select
                value={metro}
                onChange={(e) => {
                  setMetro(e.target.value);
                  applyHelperPlate(e.target.value, series, classNum, lastDigits);
                }}
                className="w-full h-11 app-input rounded-xl px-3 font-mono text-xs font-semibold cursor-pointer"
              >
                {METRO_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-xs font-semibold text-sub">
                {t('2. Class Number', '২. ক্লাস নম্বর')}
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={classNum}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setClassNum(val);
                    applyHelperPlate(metro, series, val, lastDigits);
                  }}
                  placeholder="15"
                  className="w-16 h-11 app-input rounded-xl px-2.5 text-center font-mono text-sm font-bold"
                />
                <div className="flex flex-wrap gap-1 flex-1">
                  {QUICK_CLASSES.slice(0, 5).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setClassNum(c);
                        applyHelperPlate(metro, series, c, lastDigits);
                      }}
                      className={`h-9 px-2.5 rounded-lg font-mono text-xs font-semibold border transition-colors cursor-pointer ${
                        classNum === c
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'app-surface text-sub'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-xs font-semibold text-sub">
                {t('3. Last 4 Digits', '৩. শেষ ৪ ডিজিট')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={lastDigits}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setLastDigits(val);
                    applyHelperPlate(metro, series, classNum, val);
                  }}
                  placeholder="1234"
                  className="flex-1 h-11 app-input rounded-xl px-3 font-mono text-base font-bold tracking-widest"
                />
                <button
                  type="button"
                  onClick={() => setShowHelper(false)}
                  className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{t('Done', 'সম্পন্ন')}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-semibold text-sub">
              {t('Series Letter', 'সিরিজ অক্ষর')}
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-11 gap-1.5">
              {SERIES_LETTERS.map((s) => {
                const active = series === s.code;
                return (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => {
                      setSeries(s.code);
                      applyHelperPlate(metro, s.code, classNum, lastDigits);
                    }}
                    className={`py-2 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'app-surface text-main hover:border-emerald-500/50'
                    }`}
                  >
                    <span className="block text-sm font-bold leading-none mb-1">{s.bn}</span>
                    <span className="block font-mono text-[10px] font-semibold opacity-85">
                      {s.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
