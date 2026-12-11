'use client';

import React from 'react';
import { ShieldCheck, UserCheck, Wrench, Wifi, WifiOff } from 'lucide-react';
import { UserRole } from '@/lib/types';

interface RoleSwitcherProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  isOnline: boolean;
}

export const RoleSwitcher: React.FC<RoleSwitcherProps> = ({
  currentRole,
  onRoleChange,
  isOnline,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 shadow-md">
      {/* Brand & Status */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-black text-sm shadow-inner">
          GH
        </div>
        <div>
          <span className="font-extrabold text-white text-sm tracking-tight flex items-center gap-2">
            GarageHub <span className="text-emerald-400 font-mono text-xs">PWA</span>
          </span>
          <span className="text-[11px] text-slate-400 flex items-center gap-1.5 font-medium">
            {isOnline ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-emerald-400">Online DRF Sync</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-amber-400">Offline PWA Cache</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Role Picker (RBAC Simulation for Demo / Garage Staff) */}
      <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
        <button
          type="button"
          onClick={() => onRoleChange('ADMIN')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
            currentRole === 'ADMIN'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Owner / Admin</span>
          <span className="sm:hidden">Owner</span>
        </button>

        <button
          type="button"
          onClick={() => onRoleChange('MANAGER')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
            currentRole === 'MANAGER'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Receptionist / Mgr</span>
          <span className="sm:hidden">Manager</span>
        </button>

        <button
          type="button"
          onClick={() => onRoleChange('MECHANIC')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
            currentRole === 'MECHANIC'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Technician / Mechanic</span>
          <span className="sm:hidden">Tech</span>
        </button>
      </div>
    </div>
  );
};
