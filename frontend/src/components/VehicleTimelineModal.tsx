'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Wrench,
  Printer,
  Phone,
  User as UserIcon,
  CreditCard,
} from 'lucide-react';
import { Vehicle, ServiceRecord } from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface VehicleTimelineModalProps {
  vehicle: Vehicle;
  onClose: () => void;
  onOpenJobCard: (v: Vehicle) => void;
  onOpenPayment: (rec: ServiceRecord) => void;
}

export const VehicleTimelineModal: React.FC<VehicleTimelineModalProps> = ({
  vehicle,
  onClose,
  onOpenJobCard,
  onOpenPayment,
}) => {
  const { t } = usePreferences();
  const [timeline, setTimeline] = useState<ServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecordForPrint, setSelectedRecordForPrint] = useState<ServiceRecord | null>(null);

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      const data = await api.getVehicleTimeline(vehicle.id);
      setTimeline(data.timeline);
    } catch (err) {
      console.error('Error fetching timeline', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, [vehicle.id]);

  const handlePrint = (rec: ServiceRecord) => {
    setSelectedRecordForPrint(rec);
    setTimeout(() => {
      window.print();
    }, 180);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
        <div
          role="dialog"
          aria-modal="true"
          className="app-surface w-full max-w-4xl rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-fade-up"
        >
          <div className="px-5 sm:px-6 py-4 app-subtle border-b app-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 bg-cyan-500/15 rounded-xl text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-main">
                    {t('Service History Timeline', 'গাড়ির সার্ভিস হিস্ট্রি টাইমলাইন')}
                  </h2>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 px-2.5 py-0.5 rounded-lg border border-emerald-500/25 text-xs sm:text-sm">
                    {vehicle.car_number}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted mt-1">
                  <span className="inline-flex items-center gap-1 text-main font-semibold">
                    <UserIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    {vehicle.owner_name}
                  </span>
                  <span className="font-mono inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {vehicle.owner_phone}
                  </span>
                  {vehicle.vehicle_model && <span>• {vehicle.vehicle_model}</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => onOpenJobCard(vehicle)}
                className="h-10 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>{t('+ New Job', '+ নতুন কাজ')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-10 inline-flex items-center justify-center text-muted hover:text-main rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {loading ? (
              <div className="py-16 text-center text-sub text-xs sm:text-sm flex items-center justify-center gap-2.5">
                <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <span>{t('Loading service history...', 'সার্ভিস হিস্ট্রি লোড হচ্ছে...')}</span>
              </div>
            ) : timeline.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="text-main font-bold text-sm">
                  {t('No prior service records found', 'আগের কোনো সার্ভিস রেকর্ড নেই')}
                </p>
                <p className="text-muted text-xs">
                  {t(
                    'Create the first job card to begin tracking this vehicle.',
                    'এই গাড়ির প্রথম জব কার্ড তৈরি করুন।'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenJobCard(vehicle)}
                  className="h-11 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  {t('Create First Job Card', 'প্রথম জব কার্ড তৈরি করুন')}
                </button>
              </div>
            ) : (
              <div className="relative pl-6 sm:pl-8 border-l-2 app-border space-y-6">
                {timeline.map((record) => {
                  const isPaid = record.payment_status === 'Paid';
                  const isDue = record.payment_status === 'Due';
                  const isPartial = record.payment_status === 'Partial';

                  return (
                    <div key={record.id} className="relative">
                      <div
                        className={`absolute -left-[31px] sm:-left-[39px] top-5 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 ${
                          isPaid
                            ? 'bg-emerald-500'
                            : isDue
                            ? 'bg-rose-500'
                            : 'bg-amber-500'
                        }`}
                      />

                      <div className="app-subtle rounded-2xl p-4 sm:p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b app-border pb-3">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-bold text-main text-xs sm:text-sm app-surface px-2.5 py-1 rounded-lg">
                              {record.job_card_no}
                            </span>
                            <span className="text-xs text-muted font-mono inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {record.service_date}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold app-surface text-main">
                              {record.status}
                            </span>
                            <span
                              className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${
                                isPaid
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                  : isPartial
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {record.payment_status}
                            </span>
                          </div>
                        </div>

                        {/* Category & Technician Details (per SRS Step 3) */}
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted">
                            {t('Category, Details & Technician', 'কাজের বিবরণ ও টেকনিশিয়ান')} (
                            {record.items?.length || 0})
                          </h4>
                          <div className="divide-y app-border app-surface rounded-xl px-3.5 py-2">
                            {record.items &&
                              record.items.map((item, i) => (
                                <div
                                  key={i}
                                  className="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                                      {item.category}
                                    </span>
                                    <span className="text-main font-medium">
                                      {item.work_description}
                                    </span>
                                    {item.mechanic_name && (
                                      <span className="text-[11px] text-muted">
                                        • {t('Technician:', 'মেকানিক:')}{' '}
                                        <strong className="text-sub">{item.mechanic_name}</strong>
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-mono font-bold text-main text-right">
                                    ৳
                                    {(
                                      Number(item.parts_cost || 0) + Number(item.service_charge || 0)
                                    ).toLocaleString()}
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>

                        {record.notes && (
                          <p className="text-xs text-sub app-surface p-3 rounded-xl">
                            <strong>{t('Note:', 'নোট:')}</strong> {record.notes}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t app-border text-xs">
                          <div className="flex items-center gap-5">
                            <div>
                              <span className="text-muted block text-[10px] font-semibold">
                                {t('Total Bill', 'মোট বিল')}
                              </span>
                              <span className="font-mono font-bold text-main text-sm">
                                ৳{Number(record.grand_total).toLocaleString()}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted block text-[10px] font-semibold">
                                {t('Paid', 'জমা')} ({record.payment_method})
                              </span>
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                ৳{Number(record.paid_amount).toLocaleString()}
                              </span>
                            </div>
                            {Number(record.due_amount) > 0 && (
                              <div>
                                <span className="text-muted block text-[10px] font-semibold">
                                  {t('Due', 'বকেয়া')}
                                </span>
                                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-sm">
                                  ৳{Number(record.due_amount).toLocaleString()}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {Number(record.due_amount) > 0 && (
                              <button
                                type="button"
                                onClick={() => onOpenPayment(record)}
                                className="h-9 px-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>{t('Collect Due', 'বকেয়া জমা নিন')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handlePrint(record)}
                              className="h-9 px-3.5 app-surface text-main rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>{t('Print Invoice', 'রশিদ প্রিন্ট')}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedRecordForPrint && (
        <div id="printable-invoice-sheet" className="hidden print:block">
          <div style={{ maxWidth: '760px', margin: '0 auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: '12px', marginBottom: '16px' }}>
              <div>
                <h1 style={{ fontSize: '22px', fontWeight: 800, margin: 0 }}>GARAGEHUB BD</h1>
                <p style={{ fontSize: '12px', margin: '4px 0 0', color: '#475569' }}>
                  Vehicle Maintenance &amp; Service Invoice
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '14px', fontWeight: 700 }}>{selectedRecordForPrint.job_card_no}</div>
                <div style={{ fontSize: '12px', color: '#475569' }}>Date: {selectedRecordForPrint.service_date}</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '13px' }}>
              <div>
                <strong>Vehicle Plate:</strong> {vehicle.car_number}<br />
                <strong>Model:</strong> {vehicle.vehicle_model || '—'}
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong>Customer:</strong> {vehicle.owner_name}<br />
                <strong>Phone:</strong> {vehicle.owner_phone}
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '16px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #cbd5e1', textAlign: 'left' }}>
                  <th style={{ padding: '8px 4px' }}>Category</th>
                  <th style={{ padding: '8px 4px' }}>Description</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Parts (BDT)</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Service (BDT)</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(selectedRecordForPrint.items || []).map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '8px 4px', fontWeight: 600 }}>{it.category}</td>
                    <td style={{ padding: '8px 4px' }}>{it.work_description}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right' }}>{Number(it.parts_cost).toLocaleString()}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right' }}>{Number(it.service_charge).toLocaleString()}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 700 }}>
                      {(Number(it.parts_cost) + Number(it.service_charge)).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginLeft: 'auto', width: '260px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>Discount:</span>
                <span>BDT {Number(selectedRecordForPrint.discount).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid #0f172a', fontWeight: 800 }}>
                <span>Grand Total:</span>
                <span>BDT {Number(selectedRecordForPrint.grand_total).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>Paid ({selectedRecordForPrint.payment_method}):</span>
                <span>BDT {Number(selectedRecordForPrint.paid_amount).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: 700 }}>
                <span>Due Balance:</span>
                <span>BDT {Number(selectedRecordForPrint.due_amount).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
