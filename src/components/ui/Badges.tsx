import React from 'react';
import type {
  AssetCondition,
  AssetLogAction,
  AssetStatus,
  PmScheduleStatus,
  UserRole,
} from '../../types';
import { cn } from '../../utils/format';

export const StatusBadge: React.FC<{ status: AssetStatus; className?: string }> = ({
  status,
  className,
}) => {
  const styles: Record<AssetStatus, string> = {
    Tersedia: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    Digunakan: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    Maintenance: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    Disposed: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        styles[status],
        className,
      )}
    >
      {status}
    </span>
  );
};

export const ConditionBadge: React.FC<{ condition: AssetCondition; className?: string }> = ({
  condition,
  className,
}) => {
  const styles: Record<AssetCondition, string> = {
    Baik: 'bg-teal-50 text-teal-700 ring-teal-600/20',
    'Rusak Ringan': 'bg-orange-50 text-orange-700 ring-orange-600/20',
    'Rusak Berat': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        styles[condition],
        className,
      )}
    >
      {condition}
    </span>
  );
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  const styles: Record<UserRole, string> = {
    admin: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    operator: 'bg-cyan-50 text-cyan-800 ring-cyan-600/20',
    viewer: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  };
  const labels: Record<UserRole, string> = {
    admin: 'Admin',
    operator: 'Operator / Staff',
    viewer: 'Viewer',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        styles[role] ?? styles.viewer,
      )}
    >
      {labels[role] ?? role}
    </span>
  );
};

export const LogActionBadge: React.FC<{ action: AssetLogAction }> = ({ action }) => {
  const styles: Record<AssetLogAction, string> = {
    'Tambah Aset': 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    'Perubahan Status': 'bg-blue-50 text-blue-700 ring-blue-600/20',
    'Mutasi Departemen/PIC': 'bg-violet-50 text-violet-700 ring-violet-600/20',
    'Perubahan Kondisi': 'bg-orange-50 text-orange-700 ring-orange-600/20',
    Perbaikan: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    'Preventive Maintenance': 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
    'Lapor Kerusakan': 'bg-rose-50 text-rose-700 ring-rose-600/20',
    'Import Excel': 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    'Update Data': 'bg-slate-100 text-slate-700 ring-slate-500/20',
    'Hapus Aset': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        styles[action],
      )}
    >
      {action}
    </span>
  );
};

export const PmStatusBadge: React.FC<{ status: PmScheduleStatus; className?: string }> = ({
  status,
  className,
}) => {
  const styles: Record<PmScheduleStatus, string> = {
    Terjadwal: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    'Jatuh Tempo': 'bg-amber-50 text-amber-800 ring-amber-600/20',
    Selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    Terlambat: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        styles[status],
        className,
      )}
    >
      {status}
    </span>
  );
};
