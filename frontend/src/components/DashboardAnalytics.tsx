'use client';

import React from 'react';
import {
  Car,
  TrendingUp,
  AlertTriangle,
  Clock,
  Users,
  ArrowUpRight,
  History,
  CreditCard,
  Layers,
} from 'lucide-react';
import { DashboardData } from '@/lib/types';
import { usePreferences } from '@/lib/preferences';

interface DashboardAnalyticsProps {
  data: DashboardData;
  onSelectCar: (carNumber: string) => void;
  onOpenPayment: (rec: any) => void;
  onNavigateTab?: (tab: 'services' | 'fleet' | 'mechanics') => void;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; bar: string; bn: string }> = {
  Wheel: { bg: 'bg-sky-500/12', text: 'text-sky-600 dark:text-sky-400', bar: 'bg-sky-500', bn: 'চাকা ও টায়ার' },
  Glass: { bg: 'bg-cyan-500/12', text: 'text-cyan-600 dark:text-cyan-400', bar: 'bg-cyan-500', bn: 'গ্লাস ও উইন্ডশিল্ড' },
  Engine: { bg: 'bg-amber-500/12', text: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500', bn: 'ইঞ্জিন সার্ভিসিং' },
  Color: { bg: 'bg-fuchsia-500/12', text: 'text-fuchsia-600 dark:text-fuchsia-400', bar: 'bg-fuchsia-500', bn: 'রঙ ও ডেন্টিং' },
  'CNG / LPG': { bg: 'bg-emerald-500/12', text: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500', bn: 'গ্যাস ও সিলিন্ডার' },
  Fuel: { bg: 'bg-rose-500/12', text: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500', bn: 'ফুয়েল সিস্টেম' },
  Chassis: { bg: 'bg-orange-500/12', text: 'text-orange-600 dark:text-orange-400', bar: 'bg-orange-500', bn: 'চ্যাসিস ও সাসপেনশন' },
};

export const DashboardAnalytics: React.FC<DashboardAnalyticsProps> = ({
  data,
  onSelectCar,
  onOpenPayment,
  onNavigateTab,
}) => {
  const { t, lang } = usePreferences();
  const { kpis, category_analytics, monthly_revenue, recent_services, top_mechanics } = data;

  const totalCategoryRevenue = category_analytics.reduce((acc, c) => acc + c.total_amount, 0) || 1;
  const maxMonthlyValue = Math.max(
    ...monthly_revenue.map((m) => Math.max(m.revenue, m.billed || 0)),
    10000
  );

  return (
    <div className="space-y-6 sm:space-y-7 animate-fade-up">
      {/* 1. 4 SRS Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Cars Serviced */}
        <div className="relative overflow-hidden app-surface rounded-2xl p-5">
          <div className="absolute top-0 inset-x-0 h-1 bg-sky-500" />
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-sub block">
                {t('Total Cars Serviced', 'সার্ভিসকৃত গাড়ি')}
              </span>
              <span className="text-[11px] text-muted">
                {t('Today & this month', 'আজ ও এই মাসের হিসাব')}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-main">
              {kpis.cars_serviced_today.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full">
              {t('Today', 'আজ')}
            </span>
          </div>
          <div className="mt-3.5 pt-3 border-t app-border flex items-center justify-between text-xs">
            <span className="text-muted">{t('This Month:', 'এই মাসে মোট:')}</span>
            <strong className="text-main font-mono font-bold">
              {kpis.cars_serviced_month.toLocaleString()} {t('cars', 'টি গাড়ি')}
            </strong>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="relative overflow-hidden app-surface rounded-2xl p-5">
          <div className="absolute top-0 inset-x-0 h-1 bg-emerald-500" />
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-sub block">
                {t('Total Revenue', 'মোট আয় (জমা)')}
              </span>
              <span className="text-[11px] text-muted">
                {t('Payments received', 'মোট গৃহীত পেমেন্ট')}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">৳</span>
            <span className="text-3xl font-extrabold font-mono text-main">
              {kpis.revenue_today.toLocaleString()}
            </span>
          </div>
          <div className="mt-3.5 pt-3 border-t app-border flex items-center justify-between text-xs">
            <span className="text-muted">{t('This Month:', 'এই মাসে আয়:')}</span>
            <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">
              ৳{kpis.revenue_month.toLocaleString()}
            </strong>
          </div>
        </div>

        {/* Total Due */}
        <div className="relative overflow-hidden app-surface rounded-2xl p-5">
          <div className="absolute top-0 inset-x-0 h-1 bg-rose-500" />
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-sub block">
                {t('Total Due', 'মোট বকেয়া')}
              </span>
              <span className="text-[11px] text-muted">
                {t('Pending customer bills', 'কাস্টমারদের কাছে পাওনা')}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold text-rose-600 dark:text-rose-400">৳</span>
            <span className="text-3xl font-extrabold font-mono text-rose-600 dark:text-rose-400">
              {kpis.total_due.toLocaleString()}
            </span>
          </div>
          <div className="mt-3.5 pt-3 border-t app-border flex items-center justify-between text-xs">
            <span className="text-muted">{t('Status:', 'অবস্থা:')}</span>
            {onNavigateTab ? (
              <button
                type="button"
                onClick={() => onNavigateTab('services')}
                className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold cursor-pointer hover:underline"
              >
                <span>{t('Collect Dues', 'বকেয়া আদায়')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-rose-500 font-semibold">{t('Pending', 'বাকি আছে')}</span>
            )}
          </div>
        </div>

        {/* Active Jobs */}
        <div className="relative overflow-hidden app-surface rounded-2xl p-5">
          <div className="absolute top-0 inset-x-0 h-1 bg-amber-500" />
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-sub block">
                {t('Active Jobs', 'চলমান কাজ')}
              </span>
              <span className="text-[11px] text-muted">
                {t('Currently in workshop', 'গ্যারেজে কাজ চলছে')}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
              {kpis.active_jobs.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-muted">
              {t('cars in garage', 'টি গাড়ি')}
            </span>
          </div>
          <div className="mt-3.5 pt-3 border-t app-border flex items-center justify-between text-xs">
            <span className="text-muted">{t('Technician Queue:', 'মেকানিক কিউ:')}</span>
            {onNavigateTab ? (
              <button
                type="button"
                onClick={() => onNavigateTab('mechanics')}
                className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold cursor-pointer hover:underline"
              >
                <span>{t('View Tasks', 'কাজ দেখুন')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-sub font-medium">{t('Active', 'সচল')}</span>
            )}
          </div>
        </div>
      </section>

      {/* 2. SRS Analytics: 7 Categories Breakdown + 6-Month Income Graph & Top Mechanics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Category-wise Work Chart */}
        <div className="lg:col-span-7 app-surface rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b app-border">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-main">
                  {t('Work & Income by 7 Categories', '৭টি ক্যাটাগরি অনুযায়ী কাজ ও আয়')}
                </h3>
                <p className="text-xs text-muted">
                  {t(
                    'Share of jobs and total revenue across workshop departments',
                    'কোন ক্যাটাগরিতে কত কাজ ও কত টাকা আয় হচ্ছে তার শতকরা হিসাব'
                  )}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 px-3 py-1 rounded-xl">
              {t('Total', 'মোট')} ৳{totalCategoryRevenue.toLocaleString()}
            </span>
          </div>

          <div className="space-y-4">
            {category_analytics.map((cat) => {
              const colors = CATEGORY_COLORS[cat.category] || {
                bg: 'bg-emerald-500/10',
                text: 'text-emerald-600',
                bar: 'bg-emerald-500',
                bn: cat.category,
              };
              const percent = Math.round((cat.total_amount / totalCategoryRevenue) * 100);

              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg font-bold text-[11px] ${colors.bg} ${colors.text}`}
                      >
                        {lang === 'bn' ? `${cat.category} (${colors.bn})` : cat.category}
                      </span>
                      <span className="text-muted font-mono">
                        {cat.count.toLocaleString()} {t('jobs', 'টি কাজ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-main font-bold">
                        ৳{cat.total_amount.toLocaleString()}
                      </span>
                      <span className="text-muted text-[11px] font-mono w-9 text-right">
                        {percent}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full app-subtle rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${colors.bar} transition-all duration-500`}
                      style={{ width: `${Math.max(percent, cat.count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Monthly Income Graph + Top Mechanics */}
        <div className="lg:col-span-5 space-y-5 sm:space-y-6">
          <div className="app-surface rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 mb-4 border-b app-border">
              <div>
                <h3 className="text-base font-bold text-main">
                  {t('Monthly Income Graph', 'মাসিক আয়ের গ্রাফ')}
                </h3>
                <p className="text-xs text-muted">
                  {t('Past 6 months comparison', 'গত ৬ মাসের আয়ের তুলনা')}
                </p>
              </div>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                {t('6 Months', '৬ মাস')}
              </span>
            </div>

            <div className="flex items-end justify-between h-44 gap-2.5 pt-6 px-1">
              {monthly_revenue.map((m, idx) => {
                const paidHeight = Math.min(
                  100,
                  Math.max(10, Math.round((m.revenue / maxMonthlyValue) * 100))
                );
                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center gap-2 group relative h-full justify-end"
                  >
                    <div className="absolute -top-2 opacity-0 group-hover:opacity-100 transition-opacity app-surface text-main text-[10px] font-mono px-2.5 py-1 rounded-lg shadow-lg pointer-events-none whitespace-nowrap z-20">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        ৳{m.revenue.toLocaleString()}
                      </span>{' '}
                      ({m.cars_count})
                    </div>
                    <div className="w-full app-subtle rounded-xl flex items-end justify-center h-32 p-1 overflow-hidden">
                      <div
                        className="w-full bg-emerald-500 hover:bg-emerald-400 transition-all rounded-lg"
                        style={{ height: `${paidHeight}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-muted font-mono font-medium truncate w-full text-center">
                      {m.month.slice(0, 3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="app-surface rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 mb-3 border-b app-border">
              <h3 className="text-base font-bold text-main flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t('Top Mechanics', 'সেরা মেকানিক তালিকা')}</span>
              </h3>
              <span className="text-xs text-muted">
                {t('Completed tasks', 'সম্পন্ন কাজ')}
              </span>
            </div>

            <div className="divide-y app-border">
              {top_mechanics.map((m, idx) => (
                <div
                  key={m.id}
                  className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg app-subtle text-main font-mono flex items-center justify-center font-bold text-[11px] shrink-0">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <strong className="text-main block truncate">{m.name}</strong>
                      <span className="text-muted text-[11px] truncate block">{m.specialty}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold block">
                      {m.completed_jobs.toLocaleString()} {t('done', 'সম্পন্ন')}
                    </span>
                    <span className="text-[10px] font-mono text-muted">
                      {m.total_jobs.toLocaleString()} {t('assigned', 'মোট কাজ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Recent Service Log */}
      <section className="app-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b app-border">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-main">
              {t('Recent Service Logs', 'সর্বশেষ সার্ভিস তালিকা')}
            </h3>
            <p className="text-xs text-muted">
              {t(
                'Latest vehicles serviced — click any car number to open its full timeline',
                'সর্বশেষ যে গাড়িগুলোর কাজ হয়েছে তার সংক্ষিপ্ত তালিকা'
              )}
            </p>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('services')}
              className="h-9 px-3.5 rounded-xl app-subtle text-main text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
            >
              <span>{t('View All Job Cards', 'সব জব কার্ড দেখুন')}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            </button>
          )}
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {recent_services.map((log) => (
            <div key={log.id} className="p-4 rounded-xl app-subtle space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCar(log.car_number)}
                  className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/25"
                >
                  {log.car_number}
                </button>
                <span className="font-mono text-[11px] text-muted">{log.job_card_no}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-main font-semibold">{log.owner_name}</span>
                <span className="font-mono font-bold text-main">
                  ৳{log.grand_total.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {log.categories.map((c, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md app-surface text-sub text-[10px] font-medium"
                  >
                    {c}
                  </span>
                ))}
              </div>

              <div className="pt-2 border-t app-border flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sub">{log.status}</span>
                <div className="flex items-center gap-1.5">
                  {log.due_amount > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenPayment(log)}
                      className="h-8 px-2.5 rounded-lg bg-amber-500 text-white font-bold text-[11px]"
                    >
                      {t('Pay Due', 'বকেয়া জমা')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectCar(log.car_number)}
                    className="h-8 px-2.5 rounded-lg app-surface text-main text-[11px] font-semibold"
                  >
                    {t('History', 'হিস্ট্রি')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border app-border">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="app-subtle border-b app-border text-muted font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">{t('Job Card', 'জব কার্ড')}</th>
                <th className="py-3.5 px-4">{t('Car Number', 'গাড়ির নম্বর')}</th>
                <th className="py-3.5 px-4">{t('Customer', 'মালিকের নাম')}</th>
                <th className="py-3.5 px-4">{t('Categories', 'কাজের ধরন')}</th>
                <th className="py-3.5 px-4 text-right">{t('Amount', 'বিল')}</th>
                <th className="py-3.5 px-4 text-center">{t('Status', 'অবস্থা')}</th>
                <th className="py-3.5 px-4 text-center">{t('Payment', 'পেমেন্ট')}</th>
                <th className="py-3.5 px-4 text-right">{t('Actions', 'অ্যাকশন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y app-border">
              {recent_services.map((log) => (
                <tr key={log.id} className="hover:bg-emerald-500/5 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-main whitespace-nowrap">
                    {log.job_card_no}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectCar(log.car_number)}
                      className="font-mono text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/25 transition-colors cursor-pointer"
                    >
                      {log.car_number}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-main">{log.owner_name}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {log.categories.map((c, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md app-subtle text-sub text-[10px] font-semibold"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-main whitespace-nowrap">
                    ৳{log.grand_total.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        log.status === 'Delivered'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : log.status === 'Ready'
                          ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                          : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        log.payment_status === 'Paid'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : log.payment_status === 'Partial'
                          ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                          : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {log.payment_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {log.due_amount > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenPayment(log)}
                          className="h-8 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CreditCard className="w-3 h-3" />
                          <span>{t('Pay', 'জমা')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectCar(log.car_number)}
                        className="h-8 px-2.5 rounded-lg app-subtle text-main text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <History className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        <span>{t('History', 'হিস্ট্রি')}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
