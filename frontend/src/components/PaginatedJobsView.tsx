'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  RefreshCw,
  History,
  PlusCircle,
  Download,
  SlidersHorizontal,
  X,
  CreditCard,
} from 'lucide-react';
import {
  ServiceRecord,
  PaginatedResponse,
  ServiceStatusType,
  ServiceCategoryType,
} from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { PaginationBar } from './PaginationBar';

interface PaginatedJobsViewProps {
  onSelectCar: (carNumber: string) => void;
  onOpenPayment: (rec: ServiceRecord) => void;
  onNewIntake: () => void;
}

const CATEGORIES: ServiceCategoryType[] = [
  'Wheel',
  'Glass',
  'Engine',
  'Color',
  'CNG / LPG',
  'Fuel',
  'Chassis',
];

export const PaginatedJobsView: React.FC<PaginatedJobsViewProps> = ({
  onSelectCar,
  onOpenPayment,
  onNewIntake,
}) => {
  const { t } = usePreferences();
  const [data, setData] = useState<PaginatedResponse<ServiceRecord> | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [status, setStatus] = useState<string>('ALL');
  const [paymentStatus, setPaymentStatus] = useState<string>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [ordering, setOrdering] = useState<string>('-service_date');

  const STATUS_TABS = [
    { key: 'ALL', label: t('All Jobs', 'সব কাজ') },
    { key: 'Received', label: t('Received', 'গাড়ি গৃহীত') },
    { key: 'In Progress', label: t('In Progress', 'চলমান কাজ') },
    { key: 'Ready', label: t('Ready', 'প্রস্তুত') },
    { key: 'Delivered', label: t('Delivered', 'ডেলিভারি সম্পন্ন') },
  ];

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getServices({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        status: status !== 'ALL' ? status : undefined,
        payment_status: paymentStatus !== 'ALL' ? paymentStatus : undefined,
        category: category !== 'ALL' ? category : undefined,
        ordering,
      });
      setData(res);
    } catch (err) {
      console.error('Failed to fetch paginated jobs', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, status, paymentStatus, category, ordering]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleStatusChange = async (recordId: number, newStatus: ServiceStatusType) => {
    try {
      await api.updateServiceStatus(recordId, newStatus);
      fetchRecords();
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const hasActiveFilters =
    debouncedSearch !== '' ||
    status !== 'ALL' ||
    paymentStatus !== 'ALL' ||
    category !== 'ALL' ||
    ordering !== '-service_date';

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('ALL');
    setPaymentStatus('ALL');
    setCategory('ALL');
    setOrdering('-service_date');
    setPage(1);
  };

  const exportCsvPage = () => {
    if (!data || data.results.length === 0) return;
    const headers = [
      'Job Card',
      'Service Date',
      'Car Plate',
      'Customer',
      'Phone',
      'Grand Total (BDT)',
      'Paid (BDT)',
      'Due (BDT)',
      'Status',
      'Payment Status',
    ];
    const rows = data.results.map((r) => [
      r.job_card_no,
      r.service_date,
      r.car_number,
      `"${(r.owner_name || '').replace(/"/g, '""')}"`,
      r.owner_phone,
      r.grand_total,
      r.paid_amount,
      r.due_amount,
      r.status,
      r.payment_status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `garagehub-jobcards-page-${page}.csv`;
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
              {t('Workshop Job Cards', 'ওয়ার্কশপ জব কার্ড তালিকা')}
            </h2>
            {data && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                {data.count.toLocaleString()} {t('Records', 'টি জব কার্ড')}
              </span>
            )}
          </div>
          <p className="text-xs text-muted mt-0.5">
            {t(
              'Track vehicle repair progress, update work stages, and receive payments',
              'গাড়ির মেরামতের অগ্রগতি দেখুন, কাজের স্ট্যাটাস আপডেট করুন এবং পেমেন্ট গ্রহণ করুন'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsvPage}
            className="h-10 px-3.5 rounded-xl app-subtle text-main text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-muted" />
            <span className="hidden sm:inline">{t('Export CSV', 'CSV ডাউনলোড')}</span>
          </button>

          <button
            type="button"
            onClick={fetchRecords}
            className="h-10 w-10 inline-flex items-center justify-center text-sub hover:text-main rounded-xl app-subtle transition-colors cursor-pointer"
            title={t('Refresh', 'রিফ্রেশ')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onNewIntake}
            className="h-10 inline-flex items-center gap-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('+ New Vehicle Entry', '+ নতুন গাড়ি এন্ট্রি')}</span>
          </button>
        </div>
      </div>

      {/* Stage Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatus(tab.key);
                setPage(1);
              }}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'app-subtle text-sub hover:text-main'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center app-subtle p-3.5 rounded-2xl">
        <div className="sm:col-span-2 lg:col-span-5 relative">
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

        <div className="lg:col-span-2">
          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="w-full h-11 app-input rounded-xl px-3 text-xs font-semibold cursor-pointer"
          >
            <option value="ALL">{t('Payment: All', 'পেমেন্ট: সব')}</option>
            <option value="Paid">{t('Paid', 'পরিশোধিত')}</option>
            <option value="Partial">{t('Partial', 'আংশিক')}</option>
            <option value="Due">{t('Due Only', 'বকেয়া')}</option>
          </select>
        </div>

        <div className="lg:col-span-3">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="w-full h-11 app-input rounded-xl px-3 text-xs font-semibold cursor-pointer"
          >
            <option value="ALL">{t('Category: All 7', 'ক্যাটাগরি: সব ৭টি')}</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={ordering}
            onChange={(e) => {
              setOrdering(e.target.value);
              setPage(1);
            }}
            className="w-full h-11 app-input rounded-xl px-3 text-xs font-semibold cursor-pointer"
          >
            <option value="-service_date">{t('Newest First', 'নতুন আগে')}</option>
            <option value="service_date">{t('Oldest First', 'পুরাতন আগে')}</option>
            <option value="-due_amount">{t('Highest Due', 'সর্বোচ্চ বকেয়া')}</option>
            <option value="-grand_total">{t('Highest Bill', 'সর্বোচ্চ বিল')}</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs">
          <span className="text-main flex items-center gap-2 font-medium">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{t('Filters applied', 'ফিল্টার চালু আছে')}</span>
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="text-emerald-700 dark:text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t('Reset filters', 'ফিল্টার মুছুন')}</span>
          </button>
        </div>
      )}

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-36 rounded-2xl app-subtle animate-pulse" />
          ))
        ) : !data || data.results.length === 0 ? (
          <div className="py-12 text-center app-subtle rounded-2xl">
            <p className="text-main font-bold text-sm mb-1">
              {t('No job cards found', 'কোনো জব কার্ড পাওয়া যায়নি')}
            </p>
            <p className="text-muted text-xs">
              {t('Try clearing filters or searching another plate.', 'ফিল্টার পরিবর্তন করে আবার খুঁজুন।')}
            </p>
          </div>
        ) : (
          data.results.map((rec) => {
            const hasDue = Number(rec.due_amount) > 0;
            return (
              <div key={rec.id} className="p-4 rounded-2xl app-subtle space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCar(rec.car_number)}
                    className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/25"
                  >
                    {rec.car_number}
                  </button>
                  <span className="font-mono text-xs text-muted">
                    {rec.job_card_no} • {rec.service_date}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-main">{rec.owner_name}</p>
                    <p className="text-xs font-mono text-muted">
                      {rec.owner_phone} {rec.vehicle_model ? `• ${rec.vehicle_model}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono font-bold text-sm text-main">
                      ৳{Number(rec.grand_total).toLocaleString()}
                    </span>
                    {hasDue ? (
                      <span className="block font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                        {t('Due', 'বকেয়া')} ৳{Number(rec.due_amount).toLocaleString()}
                      </span>
                    ) : (
                      <span className="block font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        {t('Paid', 'পরিশোধিত')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2.5 border-t app-border flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={rec.status}
                    onChange={(e) =>
                      handleStatusChange(rec.id, e.target.value as ServiceStatusType)
                    }
                    className="h-9 rounded-xl px-2.5 text-xs font-bold app-input"
                  >
                    <option value="Received">Received</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Ready">Ready</option>
                    <option value="Delivered">Delivered</option>
                  </select>

                  <div className="flex items-center gap-2">
                    {hasDue && (
                      <button
                        type="button"
                        onClick={() => onOpenPayment(rec)}
                        className="h-9 px-3 rounded-xl bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{t('Pay Due', 'বকেয়া জমা')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectCar(rec.car_number)}
                      className="h-9 px-3 rounded-xl app-surface text-main font-semibold text-xs inline-flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>{t('History', 'হিস্ট্রি')}</span>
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
              <th className="py-3.5 px-4">{t('Job Card #', 'জব কার্ড #')}</th>
              <th className="py-3.5 px-3.5">{t('Date', 'তারিখ')}</th>
              <th className="py-3.5 px-4">{t('Car Number', 'গাড়ির নম্বর')}</th>
              <th className="py-3.5 px-4">{t('Customer & Model', 'গ্রাহক ও গাড়ি')}</th>
              <th className="py-3.5 px-3.5 text-right">{t('Bill (৳)', 'মোট বিল')}</th>
              <th className="py-3.5 px-3.5 text-right">{t('Paid (৳)', 'জমা')}</th>
              <th className="py-3.5 px-3.5 text-right">{t('Due (৳)', 'বকেয়া')}</th>
              <th className="py-3.5 px-3.5 text-center">{t('Stage', 'কাজের ধাপ')}</th>
              <th className="py-3.5 px-3.5 text-center">{t('Payment', 'পেমেন্ট')}</th>
              <th className="py-3.5 px-4 text-right">{t('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y app-border">
            {loading ? (
              <tr>
                <td colSpan={10} className="py-14 text-center text-muted">
                  {t('Loading job cards...', 'জব কার্ড লোড হচ্ছে...')}
                </td>
              </tr>
            ) : !data || data.results.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-14 text-center text-muted">
                  {t('No matching service records found.', 'কোনো রেকর্ড পাওয়া যায়নি।')}
                </td>
              </tr>
            ) : (
              data.results.map((rec) => {
                const isPaid = rec.payment_status === 'Paid';
                const isDue = rec.payment_status === 'Due';
                const hasDue = Number(rec.due_amount) > 0;

                return (
                  <tr key={rec.id} className="hover:bg-emerald-500/5 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-main whitespace-nowrap">
                      {rec.job_card_no}
                    </td>
                    <td className="py-3.5 px-3.5 text-muted font-mono whitespace-nowrap">
                      {rec.service_date}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectCar(rec.car_number)}
                        className="font-mono text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/25 text-xs transition-colors cursor-pointer"
                      >
                        {rec.car_number}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-main">{rec.owner_name}</div>
                      <div className="text-[11px] text-muted font-mono">
                        {rec.owner_phone}
                        {rec.vehicle_model ? ` • ${rec.vehicle_model}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 text-right font-mono font-bold text-main whitespace-nowrap">
                      ৳{Number(rec.grand_total).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3.5 text-right font-mono text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                      ৳{Number(rec.paid_amount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3.5 text-right font-mono font-bold whitespace-nowrap">
                      {hasDue ? (
                        <span className="text-rose-600 dark:text-rose-400">
                          ৳{Number(rec.due_amount).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3.5 text-center whitespace-nowrap">
                      <select
                        value={rec.status}
                        onChange={(e) =>
                          handleStatusChange(rec.id, e.target.value as ServiceStatusType)
                        }
                        className="h-8 text-[11px] font-bold rounded-lg px-2.5 app-input cursor-pointer"
                      >
                        <option value="Received">Received</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Ready">Ready</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-3.5 text-center whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          isPaid
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : isDue
                            ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
                            : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {rec.payment_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {hasDue && (
                          <button
                            type="button"
                            onClick={() => onOpenPayment(rec)}
                            className="h-8 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>{t('Pay Due', 'বকেয়া জমা')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectCar(rec.car_number)}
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

      {data && (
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
          itemLabel={t('job cards', 'টি জব কার্ড')}
        />
      )}
    </section>
  );
};
