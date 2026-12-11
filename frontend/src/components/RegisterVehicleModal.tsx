'use client';

import React, { useState } from 'react';
import { X, Car, CheckCircle2 } from 'lucide-react';
import { Vehicle } from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface RegisterVehicleModalProps {
  initialPlate?: string;
  onClose: () => void;
  onSuccess: (newVehicle: Vehicle) => void;
}

export const RegisterVehicleModal: React.FC<RegisterVehicleModalProps> = ({
  initialPlate = '',
  onClose,
  onSuccess,
}) => {
  const { t } = usePreferences();
  const [carNumber, setCarNumber] = useState(initialPlate.toUpperCase());
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carNumber.trim() || !ownerName.trim() || !ownerPhone.trim()) {
      setError(
        t(
          'Please provide vehicle plate number, owner name, and mobile number.',
          'অনুগ্রহ করে গাড়ির নম্বর, মালিকের নাম এবং মোবাইল নম্বর লিখুন।'
        )
      );
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const created = await api.createVehicle({
        car_number: carNumber.trim(),
        owner_name: ownerName.trim(),
        owner_phone: ownerPhone.trim(),
        vehicle_model: vehicleModel.trim(),
        notes: notes.trim(),
      });
      onSuccess(created);
    } catch (err: any) {
      setError(err?.message || t('Failed to register vehicle', 'গাড়ি রেজিস্টার করা যায়নি'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        className="app-surface w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-fade-up"
      >
        <div className="px-5 sm:px-6 py-4 app-subtle border-b app-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-emerald-500/15 rounded-xl text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-main">
                {t('Register New Vehicle', 'নতুন গাড়ি রেজিস্ট্রেশন')}
              </h2>
              <p className="text-xs text-muted">
                {t('Add vehicle and customer information', 'গাড়ি ও মালিকের তথ্য যুক্ত করুন')}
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

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-sub mb-1.5">
              {t('Car Registration No. *', 'গাড়ির নম্বর *')}
            </label>
            <input
              type="text"
              value={carNumber}
              onChange={(e) => setCarNumber(e.target.value.toUpperCase())}
              placeholder="DHAKA METRO-GA-15-1234"
              className="w-full h-12 app-input rounded-xl px-3.5 text-sm font-mono font-bold uppercase"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-sub mb-1.5">
                {t('Owner / Customer Name *', 'মালিকের নাম *')}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder={t('e.g. Arif Hossain', 'যেমন: আরিফ হোসেন')}
                className="w-full h-11 app-input rounded-xl px-3.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-sub mb-1.5">
                {t('Mobile Number *', 'মোবাইল নম্বর *')}
              </label>
              <input
                type="tel"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="01712345678"
                className="w-full h-11 app-input rounded-xl px-3.5 text-sm font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-sub mb-1.5">
              {t('Vehicle Model', 'গাড়ির মডেল')}
            </label>
            <input
              type="text"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              placeholder="Toyota Allion 2018, Honda Vezel"
              className="w-full h-11 app-input rounded-xl px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-sub mb-1.5">
              {t('Notes (optional)', 'নোট (ঐচ্ছিক)')}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('Any special notes about this car...', 'গাড়ি সম্পর্কে কোনো বিশেষ তথ্য...')}
              rows={2}
              className="w-full app-input rounded-xl p-3 text-xs sm:text-sm resize-none"
            />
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
                  : t('Save & Create Job Card', 'সেভ ও জব কার্ড তৈরি করুন')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
