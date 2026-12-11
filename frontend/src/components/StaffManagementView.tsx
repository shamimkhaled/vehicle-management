'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  UserCheck,
  Wrench,
  Search,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  KeyRound,
  Phone,
} from 'lucide-react';
import { User, UserRole, StaffUserPayload } from '@/lib/types';
import { api } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface StaffManagementViewProps {
  currentUser: User;
  onStaffChanged?: () => void;
}

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  currentUser,
  onStaffChanged,
}) => {
  const { t } = usePreferences();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');

  // Modal state
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  // Form fields
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [role, setRole] = useState<UserRole>('MANAGER');
  const [specialty, setSpecialty] = useState<string>('Engine & General Service');
  const [isActive, setIsActive] = useState<boolean>(true);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getStaffUsers({
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        search: search.trim() || undefined,
      });
      setUsers(list);
    } catch (err: any) {
      setError(
        err?.message ||
          t(
            'Unable to load staff accounts. Please sign in with a Super Admin / Owner account.',
            'স্টাফ তালিকা লোড করা যায়নি। অনুগ্রহ করে সুপার অ্যাডমিন / মালিক অ্যাকাউন্ট দিয়ে লগইন করুন।'
          )
      );
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStaff();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchStaff]);

  const openCreateModal = (defaultRole: UserRole = 'MANAGER') => {
    setEditingUser(null);
    setUsername('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setRole(defaultRole);
    setSpecialty('Engine & General Service');
    setIsActive(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setUsername(u.username);
    setPassword('');
    setFirstName(u.first_name || '');
    setLastName(u.last_name || '');
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setRole(u.role || 'MANAGER');
    setSpecialty(u.specialty || 'Engine & General Service');
    setIsActive(u.is_active !== false);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setFormError(t('Username is required.', 'ইউজারনেম আবশ্যক।'));
      return;
    }
    if (!editingUser && !password.trim()) {
      setFormError(t('Password is required for new users.', 'নতুন ইউজারের জন্য পাসওয়ার্ড আবশ্যক।'));
      return;
    }

    setSubmitting(true);
    setFormError('');

    const payload: StaffUserPayload = {
      username: username.trim(),
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      specialty: role === 'MECHANIC' ? specialty.trim() : '',
      is_active: isActive,
    };
    if (password.trim()) {
      payload.password = password.trim();
    }

    try {
      if (editingUser) {
        await api.updateStaffUser(editingUser.id, payload);
      } else {
        await api.createStaffUser(payload);
      }
      setModalOpen(false);
      await fetchStaff();
      if (onStaffChanged) onStaffChanged();
    } catch (err: any) {
      setFormError(err?.message || t('Failed to save user account.', 'ইউজার সেভ করা যায়নি।'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u: User) => {
    if (u.id === currentUser.id) return;
    const confirmed = window.confirm(
      t(
        `Delete user "${u.username}"? This action cannot be undone.`,
        `আপনি কি "${u.username}" ইউজারটি মুছে ফেলতে চান?`
      )
    );
    if (!confirmed) return;

    try {
      await api.deleteStaffUser(u.id);
      await fetchStaff();
      if (onStaffChanged) onStaffChanged();
    } catch (err: any) {
      setError(err?.message || t('Failed to delete user.', 'ইউজার মুছে ফেলা যায়নি।'));
    }
  };

  const getRoleBadge = (r: UserRole) => {
    if (r === 'ADMIN') {
      return {
        label: t('Super Admin / Owner', 'সুপার অ্যাডমিন / মালিক'),
        cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        Icon: ShieldCheck,
      };
    }
    if (r === 'MANAGER') {
      return {
        label: t('Manager / Receptionist', 'ম্যানেজার / রিসেপশনিস্ট'),
        cls: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
        Icon: UserCheck,
      };
    }
    return {
      label: t('Mechanic / Technician', 'মেকানিক / টেকনিশিয়ান'),
      cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      Icon: Wrench,
    };
  };

  return (
    <section className="app-surface rounded-2xl p-4 sm:p-6 space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b app-border">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-main">
              {t('Staff & Role Management', 'ইউজার ও রোল ম্যানেজমেন্ট')}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {t(
                'Super Admin exclusive: create Owners, Managers/Receptionists, and Mechanics with login credentials.',
                'শুধুমাত্র সুপার অ্যাডমিনের জন্য: নতুন অ্যাডমিন, ম্যানেজার এবং মেকানিক অ্যাকাউন্ট তৈরি ও নিয়ন্ত্রণ করুন।'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchStaff}
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl app-subtle text-sub hover:text-main transition-colors cursor-pointer"
            title={t('Refresh', 'রিফ্রেশ')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => openCreateModal('MANAGER')}
            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t('+ Create Role User', '+ নতুন ইউজার তৈরি করুন')}</span>
          </button>
        </div>
      </div>

      {/* Role Summary Quick-Create Cards (per SRS Step 1) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl app-subtle flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('Super Admin / Owner', 'সুপার অ্যাডমিন / মালিক')}</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              {t(
                'Full accounts, profit & loss, technician performance, and user creation.',
                'সব হিসাব-নিকাশ, লাভ-ক্ষতি, পারফরম্যান্স এবং নতুন ইউজার তৈরির ক্ষমতা।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateModal('ADMIN')}
            className="px-2.5 py-1.5 rounded-lg app-surface text-xs font-bold text-main shrink-0 cursor-pointer hover:border-emerald-500"
          >
            + {t('Add', 'যুক্ত')}
          </button>
        </div>

        <div className="p-4 rounded-2xl app-subtle flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400">
              <UserCheck className="w-4 h-4" />
              <span>{t('Manager / Receptionist', 'ম্যানেজার / রিসেপশনিস্ট')}</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              {t(
                'Vehicle registration, 7-category job cards, and receiving payments.',
                'গাড়ির নম্বর এন্ট্রি, ৭টি কাজের ক্যাটাগরি নির্বাচন এবং পেমেন্ট গ্রহণ।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateModal('MANAGER')}
            className="px-2.5 py-1.5 rounded-lg app-surface text-xs font-bold text-main shrink-0 cursor-pointer hover:border-cyan-500"
          >
            + {t('Add', 'যুক্ত')}
          </button>
        </div>

        <div className="p-4 rounded-2xl app-subtle flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Wrench className="w-4 h-4" />
              <span>{t('Mechanic / Technician', 'মেকানিক / টেকনিশিয়ান')}</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              {t(
                'Logs in with own ID to view assigned vehicles and mark tasks Completed.',
                'নিজের আইডি থেকে লগইন করে নির্ধারিত গাড়ির কাজ দেখা ও সম্পন্ন করা।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateModal('MECHANIC')}
            className="px-2.5 py-1.5 rounded-lg app-surface text-xs font-bold text-main shrink-0 cursor-pointer hover:border-amber-500"
          >
            + {t('Add', 'যুক্ত')}
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { key: 'ALL', label: t('All Roles', 'সব রোল') },
            { key: 'ADMIN', label: t('Admins', 'অ্যাডমিন') },
            { key: 'MANAGER', label: t('Managers', 'ম্যানেজার') },
            { key: 'MECHANIC', label: t('Mechanics', 'মেকানিক') },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRoleFilter(tab.key)}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                roleFilter === tab.key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'app-subtle text-sub hover:text-main'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search username, name, phone...', 'নাম, ইউজারনেম বা ফোন খুঁজুন...')}
            className="w-full h-10 pl-10 pr-3 app-input rounded-xl text-xs"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Staff List (Responsive Cards on Mobile, Table on Desktop) */}
      <div className="md:hidden space-y-3">
        {users.map((u) => {
          const badge = getRoleBadge(u.role);
          const BadgeIcon = badge.Icon;
          return (
            <div key={u.id} className="p-4 rounded-2xl app-subtle space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-main">
                    {`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username}
                  </p>
                  <p className="text-xs font-mono text-muted">@{u.username}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 ${badge.cls}`}
                >
                  <BadgeIcon className="w-3 h-3" />
                  {badge.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between text-xs text-sub gap-2">
                <span className="font-mono inline-flex items-center gap-1">
                  <Phone className="w-3 h-3 text-muted" />
                  {u.phone || '—'}
                </span>
                {u.specialty && <span className="text-muted">{u.specialty}</span>}
              </div>

              <div className="pt-2 border-t app-border flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    u.is_active !== false
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-500'
                  }`}
                >
                  {u.is_active !== false ? t('Active', 'সক্রিয়') : t('Disabled', 'নিষ্ক্রিয়')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(u)}
                    className="h-8 px-3 rounded-lg app-surface text-xs font-semibold text-main inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{t('Edit', 'এডিট')}</span>
                  </button>
                  {u.id !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => handleDelete(u)}
                      className="h-8 px-2.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden md:block overflow-x-auto rounded-2xl border app-border">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="app-subtle text-muted font-bold uppercase tracking-wider text-[11px] border-b app-border">
              <th className="py-3.5 px-4">{t('Staff Name', 'স্টাফের নাম')}</th>
              <th className="py-3.5 px-4">{t('Login Username', 'ইউজারনেম')}</th>
              <th className="py-3.5 px-4">{t('Assigned Role', 'নির্ধারিত রোল')}</th>
              <th className="py-3.5 px-4">{t('Phone & Specialty', 'ফোন ও দক্ষতা')}</th>
              <th className="py-3.5 px-4 text-center">{t('Status', 'অবস্থা')}</th>
              <th className="py-3.5 px-4 text-right">{t('Actions', 'অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y app-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted">
                  {t('Loading staff directory...', 'স্টাফ তালিকা লোড হচ্ছে...')}
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted">
                  {t('No staff accounts found.', 'কোনো স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।')}
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const badge = getRoleBadge(u.role);
                const BadgeIcon = badge.Icon;
                return (
                  <tr key={u.id} className="hover:bg-emerald-500/5 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-main">
                        {`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username}
                      </div>
                      {u.email && <div className="text-[11px] text-muted">{u.email}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-main">
                      {u.username}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1.5 ${badge.cls}`}
                      >
                        <BadgeIcon className="w-3.5 h-3.5" />
                        <span>{badge.label}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-main">{u.phone || '—'}</div>
                      {u.role === 'MECHANIC' && u.specialty && (
                        <div className="text-[11px] text-muted">{u.specialty}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          u.is_active !== false
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {u.is_active !== false ? t('Active', 'সক্রিয়') : t('Disabled', 'নিষ্ক্রিয়')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="h-8 px-3 rounded-lg app-subtle text-main font-semibold text-xs inline-flex items-center gap-1 hover:opacity-85 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{t('Edit / Role', 'এডিট / রোল')}</span>
                        </button>
                        {u.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                            title={t('Delete user', 'ইউজার মুছুন')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Role User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div
            role="dialog"
            aria-modal="true"
            className="app-surface w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-up"
          >
            <div className="px-5 sm:px-6 py-4 app-subtle border-b app-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-main">
                    {editingUser
                      ? t(`Edit User: ${editingUser.username}`, `ইউজার এডিট: ${editingUser.username}`)
                      : t('Create New Role User', 'নতুন রোল ইউজার তৈরি করুন')}
                  </h3>
                  <p className="text-xs text-muted">
                    {t(
                      'Assign role permissions and login credentials',
                      'ইউজারের রোল এবং লগইন তথ্য নির্ধারণ করুন'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl text-muted hover:text-main cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs">
                  {formError}
                </div>
              )}

              {/* Role Picker Cards */}
              <div>
                <label className="block text-xs font-bold text-sub mb-2">
                  {t('Select User Role *', 'ইউজার রোল নির্বাচন করুন *')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['ADMIN', 'MANAGER', 'MECHANIC'] as const).map((r) => {
                    const active = role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'app-subtle text-main'
                        }`}
                      >
                        <span className="block text-xs font-bold">
                          {r === 'ADMIN'
                            ? t('Super Admin', 'সুপার অ্যাডমিন')
                            : r === 'MANAGER'
                            ? t('Manager', 'ম্যানেজার')
                            : t('Mechanic', 'মেকানিক')}
                        </span>
                        <span
                          className={`block text-[10px] mt-0.5 ${
                            active ? 'text-emerald-100' : 'text-muted'
                          }`}
                        >
                          {r === 'ADMIN'
                            ? t('Owner', 'মালিক')
                            : r === 'MANAGER'
                            ? t('Receptionist', 'রিসেপশনিস্ট')
                            : t('Technician', 'টেকনিশিয়ান')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {t('First Name', 'নামের প্রথম অংশ')}
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Tanvir"
                    className="w-full h-11 app-input rounded-xl px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {t('Last Name', 'নামের শেষ অংশ')}
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Ahmed"
                    className="w-full h-11 app-input rounded-xl px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {t('Login Username *', 'লগইন ইউজারনেম *')}
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. karim_tech"
                    className="w-full h-11 app-input rounded-xl px-3 text-sm font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {editingUser
                      ? t('New Password (optional)', 'নতুন পাসওয়ার্ড (ঐচ্ছিক)')
                      : t('Password *', 'পাসওয়ার্ড *')}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingUser ? '••••••••' : t('Enter password', 'পাসওয়ার্ড দিন')}
                    className="w-full h-11 app-input rounded-xl px-3 text-sm font-mono"
                    required={!editingUser}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {t('Mobile Number', 'মোবাইল নম্বর')}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full h-11 app-input rounded-xl px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {t('Email (optional)', 'ইমেইল (ঐচ্ছিক)')}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@garage.bd"
                    className="w-full h-11 app-input rounded-xl px-3 text-sm"
                  />
                </div>
              </div>

              {role === 'MECHANIC' && (
                <div>
                  <label className="block text-xs font-bold text-sub mb-1">
                    {t('Mechanic Specialty (for Job Card assignment)', 'মেকানিকের দক্ষতা / বিভাগ')}
                  </label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder={t(
                      'e.g. Engine Expert, CNG Specialist, Wheel Alignment',
                      'যেমন: ইঞ্জিন এক্সপার্ট, সিএনজি স্পেশালিস্ট'
                    )}
                    className="w-full h-11 app-input rounded-xl px-3 text-sm"
                  />
                </div>
              )}

              <label className="flex items-center gap-2.5 text-xs font-semibold text-main pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>
                  {t(
                    'Account is active (allow user to sign in)',
                    'অ্যাকাউন্ট সক্রিয় রাখুন (লগইন করার অনুমতি)'
                  )}
                </span>
              </label>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-5 rounded-xl app-subtle text-main text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {t('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {submitting
                      ? t('Saving...', 'সেভ হচ্ছে...')
                      : editingUser
                      ? t('Save Changes', 'পরিবর্তন সেভ করুন')
                      : t('Create User Account', 'ইউজার তৈরি করুন')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
