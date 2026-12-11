'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  PlusCircle,
  History,
  Wrench,
  Car,
  Phone,
  User as UserIcon,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vehicle } from '@/lib/types';
import { usePreferences } from '@/lib/preferences';
import { BangladeshPlatePicker } from './BangladeshPlatePicker';

interface TopSearchBarProps {
  onSelectVehicle: (vehicle: Vehicle, action: 'timeline' | 'job_card') => void;
  onQuickRegister: (plateQuery: string) => void;
}

export const TopSearchBar: React.FC<TopSearchBarProps> = ({
  onSelectVehicle,
  onQuickRegister,
}) => {
  const { t } = usePreferences();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenDropdown(false);
      }
    };
    const handleGlobalKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setOpenDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleGlobalKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleGlobalKey);
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setOpenDropdown(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.searchVehicles(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setResults(data);
          setOpenDropdown(true);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Search error', err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div ref={containerRef} className="relative w-full z-30">
      <div className="relative rounded-2xl app-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Search className="w-4 h-4" />
            </div>
            <span className="text-sm sm:text-base font-bold text-main">
              {t('Quick Vehicle Search & History', 'দ্রুত গাড়ি সার্চ ও সার্ভিস হিস্ট্রি')}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setOpenDropdown(false);
                  inputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg app-subtle text-main font-semibold transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('Clear', 'মুছুন')}</span>
              </button>
            ) : (
              <span className="hidden sm:inline">
                {t(
                  'Search by Plate or last four digit or phone or name',
                  'গাড়ির নম্বর, শেষ ৪ ডিজিট, ফোন অথবা নাম দিয়ে খুঁজুন'
                )}
              </span>
            )}
          </div>
        </div>

        <BangladeshPlatePicker
          inputRef={inputRef}
          value={query}
          onChange={(newVal) => setQuery(newVal)}
          onEnter={() => {
            if (results.length > 0) {
              onSelectVehicle(results[0], 'timeline');
              setOpenDropdown(false);
            } else if (query.trim()) {
              onQuickRegister(query.trim());
              setOpenDropdown(false);
            }
          }}
        />

        {openDropdown && (
          <div className="absolute left-0 right-0 top-full mt-2 app-surface rounded-2xl shadow-2xl overflow-hidden max-h-[440px] overflow-y-auto divide-y app-border z-50 animate-fade-up">
            {loading && (
              <div className="p-5 text-center text-sm text-sub flex items-center justify-center gap-2.5">
                <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <span>{t('Searching vehicles...', 'গাড়ি খোঁজা হচ্ছে...')}</span>
              </div>
            )}

            {!loading && results.length === 0 && (
              <div className="p-6 text-center space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-main text-sm font-bold">
                    {t(`No vehicle found for "${query}"`, `"${query}" নম্বরের কোনো গাড়ি পাওয়া যায়নি`)}
                  </p>
                  <p className="text-muted text-xs mt-1">
                    {t(
                      'New vehicle visiting your workshop? Register it and create a job card right away.',
                      'গ্যারেজে নতুন গাড়ি এসেছে? এখনই রেজিস্ট্রেশন করে জব কার্ড তৈরি করুন।'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onQuickRegister(query);
                    setOpenDropdown(false);
                  }}
                  className="h-11 inline-flex items-center gap-2 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition-all cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>
                    {t(
                      `Register "${query}" & Create Job Card`,
                      `"${query}" রেজিস্টার ও জব কার্ড তৈরি করুন`
                    )}
                  </span>
                </button>
              </div>
            )}

            {!loading &&
              results.map((veh) => (
                <div
                  key={veh.id}
                  className="p-4 hover:bg-emerald-500/5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/25 text-xs sm:text-sm">
                        {veh.car_number}
                      </span>
                      {veh.vehicle_model && (
                        <span className="text-xs text-sub font-medium px-2 py-0.5 rounded-md app-subtle">
                          {veh.vehicle_model}
                        </span>
                      )}
                      <span className="text-xs text-muted">
                        {veh.total_services_count} {t('visits', 'বার সার্ভিস')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sub">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-main">
                        <UserIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        {veh.owner_name}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Phone className="w-3.5 h-3.5 text-muted" />
                        {veh.owner_phone}
                      </span>
                      {Number(veh.total_due) > 0 && (
                        <span className="text-rose-600 dark:text-rose-400 font-mono font-bold bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/25 text-[11px]">
                          {t('Due', 'বকেয়া')}: ৳{Number(veh.total_due).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectVehicle(veh, 'timeline');
                        setOpenDropdown(false);
                      }}
                      className="h-10 inline-flex items-center gap-1.5 px-3.5 app-subtle text-main rounded-xl text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>{t('Service History', 'সার্ভিস হিস্ট্রি')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectVehicle(veh, 'job_card');
                        setOpenDropdown(false);
                      }}
                      className="h-10 inline-flex items-center gap-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>{t('+ Job Card', '+ নতুন কাজ')}</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};
