'use client';

import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Wrench,
  CheckCircle2,
  Disc,
  PanelTop,
  Cog,
  Paintbrush,
  Flame,
  Fuel,
  Shield,
} from 'lucide-react';
import {
  Vehicle,
  Mechanic,
  ServiceCategoryType,
  ServiceStatusType,
} from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

const CATEGORIES: Array<{
  key: ServiceCategoryType;
  label: string;
  bn: string;
  preset: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'Wheel', label: 'Wheel', bn: 'চাকা ও অ্যালাইনমেন্ট', preset: 'Wheel Alignment & Balancing', Icon: Disc },
  { key: 'Glass', label: 'Glass', bn: 'গ্লাস ও উইন্ডশিল্ড', preset: 'Windshield & Glass Service', Icon: PanelTop },
  { key: 'Engine', label: 'Engine', bn: 'ইঞ্জিন সার্ভিসিং', preset: 'Engine Oil & Filter Servicing', Icon: Cog },
  { key: 'Color', label: 'Color', bn: 'রঙ ও ডেন্টিং', preset: 'Denting & Spray Painting', Icon: Paintbrush },
  { key: 'CNG / LPG', label: 'CNG / LPG', bn: 'গ্যাস ও সিলিন্ডার', preset: 'CNG/LPG System & Cylinder Check', Icon: Flame },
  { key: 'Fuel', label: 'Fuel', bn: 'ফুয়েল সিস্টেম', preset: 'Fuel Pump & Line Cleaning', Icon: Fuel },
  { key: 'Chassis', label: 'Chassis', bn: 'চ্যাসিস ও সাসপেনশন', preset: 'Suspension & Brake Servicing', Icon: Shield },
];

interface JobCardModalProps {
  vehicle: Vehicle;
  mechanics: Mechanic[];
  onClose: () => void;
  onSuccess: () => void;
}

interface ItemInput {
  category: ServiceCategoryType;
  work_description: string;
  mechanic: number | null;
  parts_cost: number;
  service_charge: number;
}

export const JobCardModal: React.FC<JobCardModalProps> = ({
  vehicle,
  mechanics,
  onClose,
  onSuccess,
}) => {
  const { t, lang } = usePreferences();
  const [items, setItems] = useState<ItemInput[]>([
    {
      category: 'Engine',
      work_description: 'Engine Servicing & Oil Change',
      mechanic: mechanics[0]?.id || null,
      parts_cost: 0,
      service_charge: 0,
    },
  ]);
  const [status, setStatus] = useState<ServiceStatusType>('Received');
  const [discount, setDiscount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const addItem = (category: ServiceCategoryType, presetDesc = '') => {
    setItems((prev) => [
      ...prev,
      {
        category,
        work_description: presetDesc,
        mechanic: mechanics[0]?.id || null,
        parts_cost: 0,
        service_charge: 0,
      },
    ]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof ItemInput, val: any) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const partsSubtotal = items.reduce((sum, item) => sum + (Number(item.parts_cost) || 0), 0);
  const serviceSubtotal = items.reduce((sum, item) => sum + (Number(item.service_charge) || 0), 0);
  const grossTotal = partsSubtotal + serviceSubtotal;
  const grandTotal = Math.max(0, grossTotal - (Number(discount) || 0));
  const dueAmount = Math.max(0, grandTotal - (Number(paidAmount) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setError(t('Please add at least one service category.', 'অন্তত একটি কাজের ক্যাটাগরি যুক্ত করুন।'));
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await api.createServiceRecord({
        vehicle: vehicle.id,
        status,
        discount: Number(discount) || 0,
        paid_amount: Number(paidAmount) || 0,
        payment_method: paymentMethod,
        notes,
        items: items.map((it) => ({
          category: it.category,
          work_description: it.work_description.trim() || `${it.category} Service`,
          mechanic: it.mechanic ? Number(it.mechanic) : null,
          parts_cost: Number(it.parts_cost) || 0,
          service_charge: Number(it.service_charge) || 0,
        })),
      });
      onSuccess();
    } catch (err: any) {
      setError(err?.message || t('Failed to create job card', 'জব কার্ড তৈরি করা যায়নি'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        className="app-surface w-full max-w-5xl rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-fade-up"
      >
        <div className="px-5 sm:px-6 py-4 app-subtle border-b app-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 bg-emerald-500/15 rounded-xl text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-main">
                  {t('Create Job Card', 'নতুন জব কার্ড তৈরি')}
                </h2>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 px-2.5 py-0.5 rounded-lg border border-emerald-500/25 text-xs sm:text-sm">
                  {vehicle.car_number}
                </span>
              </div>
              <p className="text-xs text-muted truncate mt-0.5">
                {t('Owner:', 'মালিক:')} <strong className="text-main">{vehicle.owner_name}</strong>{' '}
                ({vehicle.owner_phone}) • {vehicle.vehicle_model || '—'}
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs sm:text-sm rounded-xl">
              {error}
            </div>
          )}

          {/* 7 Categories Tap Selection */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-sub block">
              {t(
                '1. Select from 7 Service Categories (tap to add)',
                '১. কাজের নির্ধারিত ৭টি ক্যাটাগরি নির্বাচন করুন (ট্যাপ করে যুক্ত করুন)'
              )}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {CATEGORIES.map(({ key, label, bn, preset, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => addItem(key, preset)}
                  className="flex flex-col items-center justify-center p-3 app-subtle hover:border-emerald-500 rounded-2xl text-center transition-all group cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-1.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-main">{label}</span>
                  <span className="text-[10px] text-muted truncate max-w-full mt-0.5">{bn}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sub">
                {t('2. Assign Mechanic & Costing', '২. মেকানিক ও খরচের বিবরণ')} ({items.length})
              </span>
              <button
                type="button"
                onClick={() => addItem('Engine', '')}
                className="h-8 px-3 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add Row', 'নতুন সারি')}</span>
              </button>
            </div>

            <div className="space-y-3">
              {items.map((it, idx) => (
                <div
                  key={idx}
                  className="p-3.5 sm:p-4 app-subtle rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-2">
                    <label className="text-[11px] font-semibold text-sub block mb-1.5">
                      {t('Category', 'ক্যাটাগরি')}
                    </label>
                    <select
                      value={it.category}
                      onChange={(e) =>
                        updateItem(idx, 'category', e.target.value as ServiceCategoryType)
                      }
                      className="w-full h-11 app-input rounded-xl px-2.5 text-xs font-semibold"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.key} value={c.key}>
                          {lang === 'bn' ? `${c.label} (${c.bn})` : c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label className="text-[11px] font-semibold text-sub block mb-1.5">
                      {t('Work Details', 'কাজের বিবরণ')}
                    </label>
                    <input
                      type="text"
                      value={it.work_description}
                      onChange={(e) => updateItem(idx, 'work_description', e.target.value)}
                      placeholder={t('e.g. Engine Oil & Filter', 'যেমন: ইঞ্জিন অয়েল ও ফিল্টার পরিবর্তন')}
                      className="w-full h-11 app-input rounded-xl px-3 text-xs sm:text-sm"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[11px] font-semibold text-sub block mb-1.5">
                      {t('Mechanic', 'মেকানিক')}
                    </label>
                    <select
                      value={it.mechanic || ''}
                      onChange={(e) =>
                        updateItem(idx, 'mechanic', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full h-11 app-input rounded-xl px-2.5 text-xs"
                    >
                      <option value="">{t('Unassigned', 'নির্ধারিত নয়')}</option>
                      {mechanics.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2 md:col-span-3">
                    <div>
                      <label className="text-[11px] font-semibold text-sub block mb-1.5">
                        {t('Parts (৳)', 'পার্টস (৳)')}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={it.parts_cost || ''}
                        onChange={(e) => updateItem(idx, 'parts_cost', e.target.value)}
                        placeholder="0"
                        className="w-full h-11 app-input rounded-xl px-2.5 text-xs sm:text-sm font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-sub block mb-1.5">
                        {t('Service (৳)', 'মজুরি (৳)')}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={it.service_charge || ''}
                        onChange={(e) => updateItem(idx, 'service_charge', e.target.value)}
                        placeholder="0"
                        className="w-full h-11 app-input rounded-xl px-2.5 text-xs sm:text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={items.length <= 1}
                      className="h-11 w-11 inline-flex items-center justify-center rounded-xl app-surface text-muted hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Billing & Payment */}
          <div className="p-5 app-subtle rounded-2xl grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-sub block mb-1.5">
                  {t('Work Status', 'কাজের অবস্থা')}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ServiceStatusType)}
                  className="w-full h-11 app-input rounded-xl px-3 text-xs sm:text-sm font-semibold"
                >
                  <option value="Received">{t('Received', 'গাড়ি গৃহীত')}</option>
                  <option value="In Progress">{t('In Progress', 'চলমান কাজ')}</option>
                  <option value="Ready">{t('Ready', 'কাজ সম্পন্ন')}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-sub block mb-1.5">
                  {t('Notes / Customer Instructions', 'নোট / নির্দেশনা')}
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('Optional workshop note...', 'প্রয়োজনীয় নোট লিখুন...')}
                  rows={3}
                  className="w-full app-input rounded-xl p-3 text-xs sm:text-sm resize-none"
                />
              </div>
            </div>

            <div className="lg:col-span-6 app-surface p-4 sm:p-5 rounded-2xl space-y-3 text-xs">
              <div className="flex justify-between text-sub">
                <span>{t('Parts Cost', 'পার্টস খরচ')}</span>
                <span className="font-mono font-semibold text-main">
                  ৳{partsSubtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-sub">
                <span>{t('Service Charge', 'সার্ভিস চার্জ')}</span>
                <span className="font-mono font-semibold text-main">
                  ৳{serviceSubtotal.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t app-border">
                <span className="text-sub font-medium">{t('Discount', 'ছাড়')}</span>
                <div className="w-32 flex items-center">
                  <span className="text-muted mr-1.5 font-bold">৳</span>
                  <input
                    type="number"
                    min="0"
                    value={discount || ''}
                    onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                    placeholder="0"
                    className="w-full h-9 app-input rounded-lg px-2.5 text-right text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-between items-baseline text-base font-extrabold text-main pt-2 border-t app-border">
                <span>{t('Grand Total', 'মোট বিল')}</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-mono text-lg">
                  ৳{grandTotal.toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t app-border">
                <div>
                  <label className="block text-[11px] text-sub mb-1">
                    {t('Paid Amount (৳)', 'জমা টাকা (৳)')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={paidAmount || ''}
                    onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                    placeholder="0"
                    className="w-full h-10 app-input rounded-xl px-3 text-xs sm:text-sm font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-sub mb-1">
                    {t('Payment Method', 'পেমেন্ট মাধ্যম')}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full h-10 app-input rounded-xl px-2.5 text-xs font-semibold"
                  >
                    <option value="Cash">{t('Cash', 'নগদ (Cash)')}</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Card">POS Card</option>
                    <option value="Bank">Bank</option>
                    <option value="Due">{t('Full Due', 'পুরো বকেয়া')}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs font-bold pt-2 border-t app-border">
                <span className="text-sub">{t('Due Amount', 'বকেয়া টাকা')}</span>
                <span
                  className={`font-mono text-sm ${
                    dueAmount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  ৳{dueAmount.toLocaleString()}
                </span>
              </div>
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
                  : t('Save Job Card', 'জব কার্ড সেভ করুন')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
