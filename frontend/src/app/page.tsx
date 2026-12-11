'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  History,
  Wrench,
  Car,
  Users,
  LogOut,
  Download,
  PlusCircle,
  RefreshCw,
  Sun,
  Moon,
  Languages,
} from 'lucide-react';
import {
  DashboardData,
  Vehicle,
  ServiceRecord,
  Mechanic,
  User,
} from '@/lib/types';
import { api, authStorage } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { usePWAInstall } from '@/lib/pwa-install';
import { LandingPage } from '@/components/LandingPage';
import { TopSearchBar } from '@/components/TopSearchBar';
import { DashboardAnalytics } from '@/components/DashboardAnalytics';
import { PaginatedJobsView } from '@/components/PaginatedJobsView';
import { FleetRegistryView } from '@/components/FleetRegistryView';
import { MechanicPortal } from '@/components/MechanicPortal';
import { StaffManagementView } from '@/components/StaffManagementView';
import { JobCardModal } from '@/components/JobCardModal';
import { VehicleTimelineModal } from '@/components/VehicleTimelineModal';
import { RegisterVehicleModal } from '@/components/RegisterVehicleModal';
import { PaymentModal } from '@/components/PaymentModal';

type ActiveTabType = 'dashboard' | 'services' | 'fleet' | 'mechanics' | 'staff';

export default function HomePage() {
  const { theme, toggleTheme, lang, toggleLang, t } = usePreferences();
  const { isStandalone, canNativePrompt, triggerInstall } = usePWAInstall();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTabType>('dashboard');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);

  // Master Data
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [selectedMechanicId, setSelectedMechanicId] = useState<number | null>(null);

  // Modals
  const [selectedVehicleForTimeline, setSelectedVehicleForTimeline] = useState<Vehicle | null>(null);
  const [selectedVehicleForJobCard, setSelectedVehicleForJobCard] = useState<Vehicle | null>(null);
  const [registerPlateQuery, setRegisterPlateQuery] = useState<string | null>(null);
  const [selectedRecordForPayment, setSelectedRecordForPayment] = useState<ServiceRecord | null>(null);

  // PWA Install Banner dismissal
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const savedUser = authStorage.getUser();
    const token = authStorage.getToken();
    if (savedUser && token) {
      setCurrentUser(savedUser);
      setIsAuthenticated(true);
      if (savedUser.role === 'MECHANIC') {
        setActiveTab('mechanics');
      }
      // Refresh live profile role from server
      api
        .getMe()
        .then((freshUser) => {
          setCurrentUser(freshUser);
          if (freshUser.role === 'MECHANIC') {
            setActiveTab('mechanics');
          }
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loadMasterData = async () => {
    setLoading(true);
    // Fire independently (not Promise.all): mechanics/search UI must not
    // wait behind the heavier dashboard payload, and vice versa.
    const dashPromise = api
      .getDashboard()
      .then((dash) => {
        if (dash) setDashboardData(dash);
      })
      .catch((err) => console.error('Failed to load dashboard', err))
      .finally(() => setLoading(false));
    const mechPromise = api
      .getMechanics()
      .then((mechs) => {
        setMechanics(mechs);
        if (mechs.length > 0) {
          setSelectedMechanicId((prev) => prev ?? mechs[0].id);
        }
      })
      .catch((err) => console.error('Failed to load mechanics', err));
    await Promise.allSettled([dashPromise, mechPromise]);
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadMasterData();
    }
  }, [isAuthenticated]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setActiveTab(user.role === 'MECHANIC' ? 'mechanics' : 'dashboard');
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  const handleCarSelect = async (carNumber: string) => {
    try {
      const results = await api.searchVehicles(carNumber);
      if (results.length > 0) {
        setSelectedVehicleForTimeline(results[0]);
      }
    } catch (err) {
      console.error('Error selecting vehicle', err);
    }
  };

  if (!isAuthenticated) {
    return (
      <LandingPage
        onLoginSuccess={handleLoginSuccess}
        onContinueAsGuest={() => {
          const guestUser: User = {
            id: 1,
            username: 'guest_manager',
            email: 'guest@garage.bd',
            first_name: 'Demo',
            last_name: 'Manager',
            role: 'MANAGER',
            role_display: 'Manager / Receptionist',
            phone: '01700000000',
          };
          setCurrentUser(guestUser);
          setIsAuthenticated(true);
          setActiveTab('dashboard');
        }}
      />
    );
  }

  const role = currentUser?.role || 'MANAGER';
  const isAdmin = role === 'ADMIN';
  const isMechanic = role === 'MECHANIC';

  // Role-based navigation tabs strictly aligned with SRS Step 1
  const allNavItems: Array<{
    id: ActiveTabType;
    label: string;
    shortLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    {
      id: 'dashboard',
      label: t('Dashboard', 'ড্যাশবোর্ড'),
      shortLabel: t('Home', 'হোম'),
      Icon: BarChart3,
      visible: !isMechanic,
    },
    {
      id: 'services',
      label: t('Job Cards', 'জব কার্ড'),
      shortLabel: t('Jobs', 'কাজ'),
      Icon: History,
      visible: !isMechanic,
    },
    {
      id: 'fleet',
      label: t('Vehicles', 'গাড়ির তালিকা'),
      shortLabel: t('Vehicles', 'গাড়ি'),
      Icon: Car,
      visible: !isMechanic,
    },
    {
      id: 'mechanics',
      label: t('Mechanic Tasks', 'মেকানিক কাজ'),
      shortLabel: t('Tasks', 'মেকানিক'),
      Icon: Wrench,
      visible: true,
    },
    {
      id: 'staff',
      label: t('Users & Roles', 'ইউজার ও রোল'),
      shortLabel: t('Users', 'ইউজার'),
      Icon: Users,
      visible: isAdmin,
    },
  ];

  const visibleNavItems = allNavItems.filter((item) => item.visible);

  const roleBadgeLabel =
    role === 'ADMIN'
      ? t('Super Admin', 'সুপার অ্যাডমিন')
      : role === 'MANAGER'
      ? t('Manager', 'ম্যানেজার')
      : t('Mechanic', 'মেকানিক');

  return (
    <div className="min-h-screen app-canvas flex flex-col relative pb-24 md:pb-10">
      {/* PWA Install Banner */}
      {canNativePrompt && !isStandalone && !bannerDismissed && (
        <div className="bg-emerald-600 px-4 py-2.5 text-xs text-white flex items-center justify-between shadow-md sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 animate-bounce shrink-0" />
            <span className="font-semibold">
              {t(
                'Install GarageHub BD to your phone or desktop for fast access',
                'দ্রুত ব্যবহারের জন্য অ্যাপটি আপনার মোবাইল বা কম্পিউটারে ইনস্টল করুন'
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerInstall}
              className="px-3 py-1 bg-white text-emerald-800 font-bold rounded-lg shadow hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {t('Install', 'ইনস্টল')}
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="text-white/85 hover:text-white px-1 cursor-pointer"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 app-header backdrop-blur-md pt-safe">
        <div className="w-full max-w-350 mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-17 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-black text-sm shadow-sm shrink-0">
              GH
            </div>
            <div className="min-w-0">
              <span className="font-display font-extrabold text-main text-base sm:text-lg tracking-tight block truncate">
                GarageHub BD
              </span>
              <div className="text-[11px] flex items-center gap-1.5 font-medium">
                {isOnline ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {t('Online', 'অনলাইন')}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-amber-600 dark:text-amber-400">
                      {t('Offline Mode', 'অফলাইন মোড')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-1 app-subtle p-1 rounded-2xl"
          >
            {visibleNavItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`h-10 px-3.5 lg:px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-sub hover:text-main'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Install PWA, New Entry, Language, Theme, User Badge, Refresh, Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isStandalone && (
              <button
                type="button"
                onClick={triggerInstall}
                className="h-10 px-2.5 sm:px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title={t('Install App', 'অ্যাপ ইনস্টল করুন')}
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{t('Install App', 'অ্যাপ ইনস্টল')}</span>
              </button>
            )}

            {!isMechanic && (
              <button
                type="button"
                onClick={() => setRegisterPlateQuery('')}
                className="hidden xl:inline-flex h-10 items-center gap-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('New Entry', 'নতুন এন্ট্রি')}</span>
              </button>
            )}

            {/* User & Role Badge */}
            <div className="hidden lg:flex items-center gap-2 px-3 h-10 rounded-xl app-subtle text-xs">
              <span className="font-bold text-main">
                {currentUser?.first_name || currentUser?.username}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {roleBadgeLabel}
              </span>
            </div>

            {/* Language Switcher (EN / বাংলা) */}
            <button
              type="button"
              onClick={toggleLang}
              className="h-10 px-2.5 sm:px-3 rounded-xl app-subtle text-main text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              title={t('Switch to বাংলা', 'Switch to English')}
            >
              <Languages className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
            </button>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl app-subtle text-main cursor-pointer"
              title={theme === 'dark' ? t('Light Mode', 'লাইট মোড') : t('Dark Mode', 'ডার্ক মোড')}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <button
              type="button"
              onClick={loadMasterData}
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center text-sub hover:text-main rounded-xl app-subtle transition-colors cursor-pointer"
              title={t('Refresh', 'রিফ্রেশ')}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="h-10 w-10 inline-flex items-center justify-center text-sub hover:text-rose-500 rounded-xl app-subtle transition-colors cursor-pointer"
              title={t('Sign Out', 'লগআউট')}
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-350 mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        {/* Top Priority Quick Vehicle Search (Shown for Admin & Manager) */}
        {!isMechanic && (
          <TopSearchBar
            onSelectVehicle={(veh, action) => {
              if (action === 'timeline') setSelectedVehicleForTimeline(veh);
              if (action === 'job_card') setSelectedVehicleForJobCard(veh);
            }}
            onQuickRegister={(plate) => setRegisterPlateQuery(plate)}
          />
        )}

        {/* Tab Views */}
        {activeTab === 'dashboard' &&
          !isMechanic &&
          (dashboardData ? (
            <DashboardAnalytics
              data={dashboardData}
              onSelectCar={handleCarSelect}
              onOpenPayment={(rec) => setSelectedRecordForPayment(rec)}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-36 rounded-2xl app-surface animate-pulse" />
              ))}
            </div>
          ))}

        {activeTab === 'services' && !isMechanic && (
          <PaginatedJobsView
            onSelectCar={handleCarSelect}
            onOpenPayment={(rec) => setSelectedRecordForPayment(rec)}
            onNewIntake={() => setRegisterPlateQuery('')}
          />
        )}

        {activeTab === 'fleet' && !isMechanic && (
          <FleetRegistryView
            onSelectCar={handleCarSelect}
            onOpenJobCard={(veh) => setSelectedVehicleForJobCard(veh)}
            onNewCar={() => setRegisterPlateQuery('')}
          />
        )}

        {activeTab === 'mechanics' && (
          <MechanicPortal
            mechanics={mechanics}
            selectedMechanicId={selectedMechanicId}
            onSelectMechanic={(id) => setSelectedMechanicId(id)}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'staff' && isAdmin && currentUser && (
          <StaffManagementView
            currentUser={currentUser}
            onStaffChanged={() => loadMasterData()}
          />
        )}
      </main>

      {/* Mobile PWA Bottom Navigation Dock */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 app-header backdrop-blur-lg border-t app-border px-2 pt-1.5 pb-safe"
      >
        <div
          className="grid gap-1 items-center max-w-lg mx-auto"
          style={{
            gridTemplateColumns: `repeat(${visibleNavItems.length}, minmax(0, 1fr))`,
          }}
        >
          {visibleNavItems.map(({ id, shortLabel, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'text-muted'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold mt-1 truncate max-w-full">
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {selectedVehicleForTimeline && (
        <VehicleTimelineModal
          vehicle={selectedVehicleForTimeline}
          onClose={() => setSelectedVehicleForTimeline(null)}
          onOpenJobCard={(veh) => {
            setSelectedVehicleForTimeline(null);
            setSelectedVehicleForJobCard(veh);
          }}
          onOpenPayment={(rec) => {
            setSelectedVehicleForTimeline(null);
            setSelectedRecordForPayment(rec);
          }}
        />
      )}

      {selectedVehicleForJobCard && (
        <JobCardModal
          vehicle={selectedVehicleForJobCard}
          mechanics={mechanics}
          onClose={() => setSelectedVehicleForJobCard(null)}
          onSuccess={() => {
            setSelectedVehicleForJobCard(null);
            loadMasterData();
          }}
        />
      )}

      {registerPlateQuery !== null && (
        <RegisterVehicleModal
          initialPlate={registerPlateQuery}
          onClose={() => setRegisterPlateQuery(null)}
          onSuccess={(newVeh) => {
            setRegisterPlateQuery(null);
            setSelectedVehicleForJobCard(newVeh);
            loadMasterData();
          }}
        />
      )}

      {selectedRecordForPayment && (
        <PaymentModal
          record={selectedRecordForPayment}
          onClose={() => setSelectedRecordForPayment(null)}
          onSuccess={() => {
            setSelectedRecordForPayment(null);
            loadMasterData();
          }}
        />
      )}
    </div>
  );
}
