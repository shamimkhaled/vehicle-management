'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CornerDownLeft,
} from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [15, 25, 50, 100],
  itemLabel,
}) => {
  const { t } = usePreferences();
  const [jumpValue, setJumpValue] = useState<string>('');

  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, currentPage * pageSize);

  const getPageNumbers = (): Array<number | 'ellipsis-left' | 'ellipsis-right'> => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) pages.push('ellipsis-left');
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (end < totalPages - 1) pages.push('ellipsis-right');
    pages.push(totalPages);
    return pages;
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(jumpValue, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= totalPages) {
      onPageChange(parsed);
      setJumpValue('');
    }
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-4 mt-2 border-t app-border">
      {/* Left: Range & Rows Selector */}
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <span>{t('Showing', 'দেখানো হচ্ছে')}</span>
          <span className="font-mono font-bold text-main">{startItem.toLocaleString()}</span>
          <span>–</span>
          <span className="font-mono font-bold text-main">{endItem.toLocaleString()}</span>
          <span>{t('of', 'মোট')}</span>
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
            {totalCount.toLocaleString()}
          </span>
          <span>{itemLabel || t('items', 'টি রেকর্ড')}</span>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="rows-per-page" className="font-medium">
            {t('Show:', 'সারি:')}
          </label>
          <select
            id="rows-per-page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-9 app-input rounded-xl px-2.5 text-xs font-mono font-semibold cursor-pointer"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / {t('page', 'পৃষ্ঠা')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Page Controls + Direct Jump */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(1)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl app-subtle text-sub hover:text-main disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
              aria-label={t('First page', 'প্রথম পৃষ্ঠা')}
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className="h-9 px-2.5 inline-flex items-center gap-1 rounded-xl app-subtle text-xs font-semibold text-sub hover:text-main disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{t('Prev', 'আগের')}</span>
            </button>

            <div className="hidden sm:flex items-center gap-1 mx-1">
              {getPageNumbers().map((p, idx) =>
                typeof p === 'string' ? (
                  <span key={`${p}-${idx}`} className="px-1.5 text-muted font-mono text-xs">
                    •••
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onPageChange(p)}
                    className={`h-9 min-w-[36px] px-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                      p === currentPage
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'app-subtle text-sub hover:text-main'
                    }`}
                  >
                    {p.toLocaleString()}
                  </button>
                )
              )}
            </div>

            <span className="sm:hidden px-2.5 py-1.5 rounded-xl app-subtle font-mono text-xs text-main">
              <strong className="text-emerald-600 dark:text-emerald-400">{currentPage}</strong> /{' '}
              {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              className="h-9 px-2.5 inline-flex items-center gap-1 rounded-xl app-subtle text-xs font-semibold text-sub hover:text-main disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <span className="hidden sm:inline">{t('Next', 'পরের')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(totalPages)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl app-subtle text-sub hover:text-main disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
              aria-label={t('Last page', 'শেষ পৃষ্ঠা')}
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>

          {totalPages > 5 && (
            <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpValue}
                onChange={(e) => setJumpValue(e.target.value)}
                placeholder={`${t('Page', 'পৃষ্ঠা')} 1-${totalPages}`}
                className="h-9 w-24 app-input rounded-xl px-2.5 text-xs font-mono"
              />
              <button
                type="submit"
                className="h-9 px-2.5 rounded-xl app-subtle text-main text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{t('Go', 'যান')}</span>
                <CornerDownLeft className="w-3 h-3" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
