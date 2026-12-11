'use client';

import React, { useState } from 'react';
import { X, CreditCard, CheckCircle2 } from 'lucide-react';
import { ServiceRecord } from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface PaymentModalProps {
  record: ServiceRecord;
  onClose: () => void;
  onSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ record, onClose, onSuccess }) => {
  const { t } = usePreferences();
  const maxDue = Number(record.due_amount) || 0;
  const [amount, setAmount] = useState<number>(maxDue);
  const [method, setMethod] = useState<string>('Cash');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const METHODS = [
    { id: 'Cash', label: t('Cash', 'নগদ') },
    { id: 'bKash', label: 'bKash' },
    { id: 'Nagad', label: 'Nagad' },
    { id: 'Card', label: t('Card', 'কার্ড') },
    { id: 'Bank', label: t('Bank', 'ব্যাংক') },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      setError(t('Please enter a valid payment amount.', 'সঠিক টাকার পরিমাণ লিখুন।'));
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await api.recordPayment(record.id, amount, method);
      onSuccess();
    } catch (err: any) {
      setError(err?.message || t('Failed to record payment', 'পেমেন্ট সংরক্ষণ করা যায়নি'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        className="app-surface w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up"
      >
        <div className="px-5 sm:px-6 py-4 app-subtle border-b app-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-amber-500/15 rounded-xl text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-main">
                {t('Receive Payment', 'বকেয়া পেমেন্ট গ্রহণ')}
              </h3>
              <p className="text-xs text-muted font-mono">
                {record.job_card_no} • {record.car_number}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 inline-flex items-center justify-center text-muted hover:text-main rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs rounded-xl">
              {error}
            </div>
          )}

          <div className="p-4 app-subtle rounded-2xl space-y-2 text-xs">
            <div className="flex justify-between text-sub">
              <span>{t('Total Bill', 'মোট বিল')}</span>
              <span className="font-mono text-main font-bold">
                ৳{Number(record.grand_total).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-sub">
              <span>{t('Already Paid', 'পূর্বে জমা')}</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                ৳{Number(record.paid_amount).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t app-border font-bold">
              <span className="text-rose-600 dark:text-rose-400">
                {t('Current Due', 'বর্তমান বকেয়া')}
              </span>
              <span className="font-mono text-base text-rose-600 dark:text-rose-400">
                ৳{maxDue.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-sub">
                {t('Amount Received (৳) *', 'জমা টাকার পরিমাণ (৳) *')}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAmount(Math.round(maxDue / 2))}
                  className="px-2 py-0.5 rounded app-subtle text-[10px] font-mono font-bold text-main cursor-pointer"
                >
                  50%
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(maxDue)}
                  className="px-2 py-0.5 rounded bg-emerald-500/15 text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                >
                  {t('Full', 'সম্পূর্ণ')}
                </button>
              </div>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-emerald-600 dark:text-emerald-400 font-bold text-base">
                ৳
              </span>
              <input
                type="number"
                min="1"
                max={maxDue}
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                className="w-full h-12 app-input rounded-xl pl-8 pr-4 text-base font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-sub">
              {t('Payment Method', 'পেমেন্ট মাধ্যম')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`h-10 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    method === m.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'app-subtle text-main'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 app-subtle text-main text-xs sm:text-sm font-semibold rounded-xl cursor-pointer"
            >
              {t('Cancel', 'বাতিল')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? t('Saving...', 'সেভ হচ্ছে...')
                  : t('Confirm Payment', 'পেমেন্ট নিশ্চিত করুন')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
