import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { LogActionBadge, RoleBadge } from '../components/ui/Badges';
import { useApp } from '../context/AppContext';
import type { AssetLogAction } from '../types';
import { formatDateTimeID } from '../utils/format';

const ACTIONS: Array<AssetLogAction | 'ALL'> = [
  'ALL',
  'Tambah Aset',
  'Perubahan Status',
  'Mutasi Departemen/PIC',
  'Perubahan Kondisi',
  'Perbaikan',
  'Preventive Maintenance',
  'Lapor Kerusakan',
  'Import Excel',
  'Update Data',
  'Hapus Aset',
];

export const LogsPage: React.FC = () => {
  const { db } = useApp();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<AssetLogAction | 'ALL'>('ALL');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.logs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (!q) return true;
      return (
        log.kodeAset.toLowerCase().includes(q) ||
        log.namaBarang.toLowerCase().includes(q) ||
        log.deskripsi.toLowerCase().includes(q) ||
        log.userName.toLowerCase().includes(q)
      );
    });
  }, [db.logs, search, actionFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Riwayat Aset (Asset Logs)
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Catatan otomatis setiap penambahan, perubahan status, mutasi departemen/PIC, dan perbaikan aset.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode aset, nama barang, deskripsi, atau user..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as AssetLogAction | 'ALL')}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
          >
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a === 'ALL' ? 'Semua Aktivitas' : a}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Waktu</th>
                <th className="py-3 px-4 font-semibold">Aset</th>
                <th className="py-3 px-4 font-semibold">Aktivitas</th>
                <th className="py-3 px-4 font-semibold">Detail Perubahan</th>
                <th className="py-3 px-4 font-semibold">Oleh User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    Tidak ada riwayat aset yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                      {formatDateTimeID(log.timestamp)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-slate-800">{log.kodeAset}</div>
                      <div className="text-xs text-slate-500 max-w-[180px] truncate">
                        {log.namaBarang}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <LogActionBadge action={log.action} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-md leading-snug">
                      {log.deskripsi}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-800 text-xs">{log.userName}</div>
                      <div className="mt-1">
                        <RoleBadge role={log.userRole} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredLogs.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
              <History className="h-8 w-8 text-slate-300" />
              Tidak ada riwayat aset yang ditemukan.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <LogActionBadge action={log.action} />
                  <span className="text-[11px] text-slate-400">
                    {formatDateTimeID(log.timestamp)}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-xs font-bold text-slate-800 mr-1.5">
                    {log.kodeAset}
                  </span>
                  <span className="text-xs text-slate-600">{log.namaBarang}</span>
                </div>
                <p className="text-sm text-slate-700 leading-snug">{log.deskripsi}</p>
                <div className="text-xs text-slate-500">
                  Oleh: <span className="font-medium text-slate-700">{log.userName}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
