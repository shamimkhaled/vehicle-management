'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Car,
  Search,
  RefreshCw,
  History,
  Wrench,
  Phone,
  PlusCircle,
  Download,
  X,
  AlertTriangle,
} from 'lucide-react';
import { Vehicle, PaginatedResponse } from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { PaginationBar } from './PaginationBar';

interface FleetRegistryViewProps {
  onSelectCar: (carNumber: string) => void;
  onOpenJobCard: (v: Vehicle) => void;
  onNewCar: () => void;
}

export const FleetRegistryView: React.FC<FleetRegistryViewProps> = ({
  onSelectCar,
  onOpenJobCard,
  onNewCar,
}) => {
  const { t } = usePreferences();
  const [data, setData] = useState<PaginatedResponse<Vehicle>>({
    count: 0,
    total_pages: 1,
    current_page: 1,
    page_size: 25,
    next: null,
    previous: null,
    results: [],
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [dueOnly, setDueOnly] = useState<boolean>(false);
  const [ordering, setOrdering] = useState<string>('-created_at');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getVehicles({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        due_only: dueOnly || undefined,
        ordering,
      });
      if (Array.isArray(res)) {
        setData({
          count: res.length,
          total_pages: 1,
          current_page: 1,
          page_size: pageSize,
          next: null,
          previous: null,
          results: res,
        });
      } else {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load vehicles', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, dueOnly, ordering]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const exportFleetCsv = () => {
    if (data.results.length === 0) return;
    const headers = [
      'Registration Plate',
      'Owner Name',
      'Phone',
      'Vehicle Model',
      'Services Count',
      'Last Service Date',
      'Total Spent (BDT)',
      'Total Due (BDT)',
    ];
    const rows = data.results.map((v) => [
      v.car_number,
      `"${(v.owner_name || '').replace(/"/g, '""')}"`,
      v.owner_phone,
      `"${(v.vehicle_model || '').replace(/"/g, '""')}"`,
      v.total_services_count,
      v.last_service_date || '',
      v.total_spent,
      v.total_due,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `garagehub-vehicles-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="app-surface rounded-2xl p-4 sm:p-6 space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b app-border">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-main">
              {t('Registered Vehicles & Customers', 'নিবন্ধিত গাড়ি ও গ্রাহক তালিকা')}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25">
              {data.count.toLocaleString()} {t('Vehicles', 'টি গাড়ি')}
            </span>
          </div>
          <p className="text-xs text-muted mt-0.5">
            {t(
              'Complete directory of customer vehicles, visit history, and outstanding balances',
              'সকল গ্রাহকের গাড়ির তালিকা, মোট সার্ভিস এবং বকেয়া হিসাব'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportFleetCsv}
            className="h-10 px-3.5 rounded-xl app-subtle text-main text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-muted" />
            <span className="hidden sm:inline">{t('Export CSV', 'CSV ডাউনলোড')}</span>
          </button>

          <button
            type="button"
            onClick={fetchVehicles}
            className="h-10 w-10 inline-flex items-center justify-center text-sub hover:text-main rounded-xl app-subtle transition-colors cursor-pointer"
            title={t('Refresh', 'রিফ্রেশ')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onNewCar}
            className="h-10 inline-flex items-center gap-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('+ Register Vehicle', '+ নতুন গাড়ি যুক্ত করুন')}</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center app-subtle p-3.5 rounded-2xl">
        <div className="sm:col-span-2 lg:col-span-6 relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t(
              'Search by Plate or last four digit or phone or name',
              'গাড়ির নম্বর, শেষ ৪ ডিজিট, ফোন অথবা নাম দিয়ে খুঁজুন'
            )}
            className="w-full h-11 pl-10 pr-8 app-input rounded-xl text-xs sm:text-sm"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute right-2.5 top-3 text-muted hover:text-main p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setDueOnly(!dueOnly);
              setPage(1);
            }}
            className={`w-full h-11 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
              dueOnly
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                : 'app-surface text-sub'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>
              {dueOnly
                ? t('Showing Due Vehicles', 'শুধু বকেয়া গাড়ি')
                : t('Filter: Due Balance', 'বকেয়া গাড়ি দেখুন')}
            </span>
          </button>
        </div>

        <div className="lg:col-span-3">
          <select
            value={ordering}
            onChange={(e) => {
              setOrdering(e.target.value);
              setPage(1);
            }}
            className="w-full h-11 app-input rounded-xl px-3 text-xs font-semibold cursor-pointer"
          >
            <option value="-created_at">{t('Recently Added', 'নতুন যুক্ত গাড়ি')}</option>
            <option value="-total_spent">{t('Highest Total Bill', 'সর্বোচ্চ বিল')}</option>
            <option value="-total_due">{t('Highest Due Balance', 'সর্বোচ্চ বকেয়া')}</option>
            <option value="-services">{t('Most Service Visits', 'সর্বোচ্চ সার্ভিস')}</option>
            <option value="car_number">{t('Plate (A–Z)', 'নম্বর প্লেট (A–Z)')}</option>
          </select>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-32 rounded-2xl app-subtle animate-pulse" />
          ))
        ) : data.results.length === 0 ? (
          <div className="py-12 text-center app-subtle rounded-2xl">
            <p className="text-main font-bold text-sm mb-1">
              {t('No vehicles found', 'কোনো গাড়ি পাওয়া যায়নি')}
            </p>
            <p className="text-muted text-xs">
              {t('Search by last 4 digits or register a new vehicle.', 'শেষ ৪ ডিজিট দিয়ে খুঁজুন অথবা নতুন গাড়ি যুক্ত করুন।')}
            </p>
          </div>
        ) : (
          data.results.map((veh) => {
            const hasDue = Number(veh.total_due) > 0;
            return (
              <div key={veh.id} className="p-4 rounded-2xl app-subtle space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCar(veh.car_number)}
                    className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/25"
                  >
                    {veh.car_number}
                  </button>
                  <span className="font-mono text-xs text-sub app-surface px-2 py-0.5 rounded-md">
                    {veh.total_services_count} {t('visits', 'বার')}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-main">{veh.owner_name}</p>
                    <p className="text-xs font-mono text-muted">
                      {veh.owner_phone} {veh.vehicle_model ? `• ${veh.vehicle_model}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono font-bold text-sm text-main">
                      ৳{Number(veh.total_spent).toLocaleString()}
                    </span>
                    {hasDue ? (
                      <span className="block font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                        {t('Due', 'বকেয়া')} ৳{Number(veh.total_due).toLocaleString()}
                      </span>
                    ) : (
                      <span className="block font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        {t('Clear', 'পরিশোধিত')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t app-border flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-muted">
                    {t('Last:', 'সর্বশেষ:')} {veh.last_service_date || '—'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCar(veh.car_number)}
                      className="h-9 px-3 rounded-xl app-surface text-main font-semibold text-xs inline-flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>{t('History', 'হিস্ট্রি')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenJobCard(veh)}
                      className="h-9 px-3 rounded-xl bg-emerald-600 text-white font-bold text-xs inline-flex items-center gap-1"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>{t('+ Job', '+ কাজ')}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Sticky Table */}
      <div className="hidden lg:block overflow-x-auto max-h-[620px] overflow-y-auto rounded-2xl border app-border">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 z-10 app-subtle shadow-xs">
            <tr className="text-muted font-bold uppercase tracking-wider text-[11px] border-b app-border">
              <th className="py-3.5 px-4">{t('Car Number', 'গাড়ির নম্বর')}</th>
              <th className="py-3.5 px-4">{t('Owner & Phone', 'মালিক ও ফোন')}</th>
              <th className="py-3.5 px-4">{t('Vehicle Model', 'মডেল')}</th>
              <th className="py-3.5 px-3.5 text-center">{t('Visits', 'মোট সার্ভিস')}</th>
              <th className="py-3.5 px-3.5">{t('Last Visit', 'সর্বশেষ তারিখ')}</th>
              <th className="py-3.5 px-4 text-right">{t('Total Spend', 'মোট খরচ')}</th>
              <th className="py-3.5 px-4 text-right">{t('Due Balance', 'বকেয়া')}</th>
              <th className="py-3.5 px-4 text-right">{t('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y app-border">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-14 text-center text-muted">
                  {t('Loading vehicles...', 'গাড়ির তালিকা লোড হচ্ছে...')}
                </td>
              </tr>
            ) : data.results.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-14 text-center text-muted">
                  {t('No vehicle records found.', 'কোনো গাড়ি পাওয়া যায়নি।')}
                </td>
              </tr>
            ) : (
              data.results.map((veh) => {
                const hasDue = Number(veh.total_due) > 0;
                return (
                  <tr key={veh.id} className="hover:bg-emerald-500/5 transition-colors">
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectCar(veh.car_number)}
                        className="font-mono text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/25 text-xs transition-colors cursor-pointer"
                      >
                        {veh.car_number}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-main">{veh.owner_name}</div>
                      <div className="text-[11px] text-muted font-mono flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {veh.owner_phone}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-sub">
                      <div className="flex items-center gap-1.5">
                        <Car className="w-3.5 h-3.5 text-muted shrink-0" />
                        <span>{veh.vehicle_model || '—'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 text-center whitespace-nowrap">
                      <span className="font-mono font-bold text-main app-subtle px-2.5 py-0.5 rounded-lg">
                        {veh.total_services_count}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 font-mono text-muted whitespace-nowrap">
                      {veh.last_service_date || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-main whitespace-nowrap">
                      ৳{Number(veh.total_spent).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold whitespace-nowrap">
                      {hasDue ? (
                        <span className="text-rose-600 dark:text-rose-400">
                          ৳{Number(veh.total_due).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          ৳0
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenJobCard(veh)}
                          className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" />
                          <span>{t('+ Job', '+ কাজ')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectCar(veh.car_number)}
                          className="h-8 px-2.5 rounded-lg app-subtle text-main text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <History className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                          <span>{t('History', 'হিস্ট্রি')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        currentPage={page}
        totalPages={data.total_pages}
        totalCount={data.count}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(1);
        }}
        itemLabel={t('vehicles', 'টি গাড়ি')}
      />
    </section>
  );
};
