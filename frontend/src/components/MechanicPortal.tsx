'use client';

import React, { useState, useEffect } from 'react';
import {
  Wrench,
  CheckCircle2,
  Clock,
  User as UserIcon,
  Phone,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { Mechanic, MechanicTask, User } from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface MechanicPortalProps {
  mechanics: Mechanic[];
  selectedMechanicId: number | null;
  onSelectMechanic: (id: number) => void;
  currentUser?: User | null;
}

export const MechanicPortal: React.FC<MechanicPortalProps> = ({
  mechanics,
  selectedMechanicId,
  onSelectMechanic,
  currentUser,
}) => {
  const { t } = usePreferences();
  const [tasks, setTasks] = useState<MechanicTask[]>([]);
  const [loading, setLoading] = useState(false);

  const isMechanicOnly =
    currentUser?.role === 'MECHANIC' && typeof currentUser.mechanic_id === 'number';
  const activeId = isMechanicOnly ? currentUser!.mechanic_id! : selectedMechanicId;

  const fetchTasks = async (id: number) => {
    setLoading(true);
    try {
      const data = await api.getMechanicTasks(id);
      setTasks(data);
    } catch (err) {
      console.error('Error fetching mechanic tasks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeId) {
      fetchTasks(activeId);
    } else if (mechanics.length > 0) {
      onSelectMechanic(mechanics[0].id);
    }
  }, [activeId, mechanics]);

  const handleToggle = async (itemId: number) => {
    try {
      await api.toggleTaskCompleted(itemId);
      if (activeId) {
        fetchTasks(activeId);
      }
    } catch (err) {
      console.error('Failed to toggle task status', err);
    }
  };

  const activeTasks = tasks.filter((tItem) => !tItem.is_completed);
  const completedTasks = tasks.filter((tItem) => tItem.is_completed);
  const selectedMechanic = mechanics.find((m) => m.id === activeId);

  return (
    <section className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="app-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-main">
                {t('Mechanic Task Queue', 'মেকানিকের কাজের তালিকা')}
              </h2>
              <p className="text-xs text-muted">
                {t(
                  'View assigned vehicle repair jobs and mark tasks Completed when finished',
                  'নির্ধারিত গাড়ির কাজ দেখুন এবং কাজ শেষ হলে সম্পন্ন বাটনে ট্যাপ করুন'
                )}
              </p>
            </div>
          </div>

          {activeId && (
            <button
              type="button"
              onClick={() => fetchTasks(activeId)}
              className="h-10 px-3.5 rounded-xl app-subtle text-main text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
              <span>{t('Refresh', 'রিফ্রেশ')}</span>
            </button>
          )}
        </div>

        {/* Mechanic Switcher Pills (Shown to Owner/Manager so they can check all bays) */}
        {!isMechanicOnly && mechanics.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
            {mechanics.map((m) => {
              const active = m.id === activeId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMechanic(m.id)}
                  className={`px-4 py-2.5 rounded-xl border text-left transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'app-subtle text-main'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">{m.name}</span>
                    {typeof m.active_jobs_count === 'number' && m.active_jobs_count > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {m.active_jobs_count}
                      </span>
                    )}
                  </div>
                  <span
                    className={`block text-[11px] mt-0.5 ${
                      active ? 'text-emerald-100' : 'text-muted'
                    }`}
                  >
                    {m.specialty}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-44 rounded-2xl app-surface animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Pending Queue */}
          <div className="space-y-4">
            <h3 className="text-sm sm:text-base font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>
                {t('Pending Tasks', 'বাকি থাকা কাজ')} — {selectedMechanic?.name || ''} (
                {activeTasks.length})
              </span>
            </h3>

            {activeTasks.length === 0 ? (
              <div className="p-10 text-center app-surface rounded-2xl space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-main text-sm sm:text-base font-bold">
                  {t('All assigned jobs are completed!', 'নির্ধারিত সব কাজ সম্পন্ন হয়েছে!')}
                </p>
                <p className="text-muted text-xs">
                  {t('No pending tasks right now.', 'এই মুহূর্তে কোনো কাজ বাকি নেই।')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {activeTasks.map((task) => (
                  <div
                    key={task.item_id}
                    className="app-surface border-2 border-amber-500/35 rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/25 text-xs sm:text-sm">
                          {task.car_number}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          {task.category}
                        </span>
                      </div>

                      <div>
                        <p className="text-base font-bold text-main leading-snug">
                          {task.work_description}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted mt-2">
                          <span className="inline-flex items-center gap-1">
                            <UserIcon className="w-3.5 h-3.5" />
                            {task.owner_name}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Phone className="w-3.5 h-3.5" />
                            {task.owner_phone}
                          </span>
                          <span className="font-mono">#{task.job_card_no}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t app-border flex items-center justify-between gap-3">
                      <span className="text-xs text-muted font-mono">{task.service_date}</span>
                      <button
                        type="button"
                        onClick={() => handleToggle(task.item_id)}
                        className="h-11 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm inline-flex items-center gap-2 transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t('Mark Completed', 'কাজ সম্পন্ন')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Completed Tasks */}
          {completedTasks.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {t('Completed Tasks', 'সম্পন্ন হওয়া কাজ')} ({completedTasks.length})
                </span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {completedTasks.slice(0, 18).map((task) => (
                  <div key={task.item_id} className="app-surface rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-main text-xs font-bold">
                        {task.car_number}
                      </span>
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t('Completed', 'সম্পন্ন')}
                      </span>
                    </div>
                    <p className="text-xs text-sub font-medium line-clamp-2">
                      <strong className="text-main">{task.category}:</strong>{' '}
                      {task.work_description}
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t app-border text-[11px] text-muted">
                      <span className="font-mono">#{task.job_card_no}</span>
                      <button
                        type="button"
                        onClick={() => handleToggle(task.item_id)}
                        className="inline-flex items-center gap-1 text-sub hover:text-main font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{t('Re-open', 'পুনরায় খুলুন')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
