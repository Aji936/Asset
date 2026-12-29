import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileDown,
  Search,
  Wrench,
} from 'lucide-react';
import { PmChecklistModal } from '../components/PmChecklistModal';
import { PmStatusBadge } from '../components/ui/Badges';
import { useApp } from '../context/AppContext';
import type { Asset, PmRecord, PmScheduleStatus } from '../types';
import { cn, formatDateID } from '../utils/format';
import { exportPmChecklistToPdf } from '../utils/pdf';
import { computePmStatus, isItCategory } from '../utils/pm';

export const MaintenancePage: React.FC = () => {
  const { db, canInputEdit, getCategoryById, getDepartmentById, updateAssetPmSchedule } = useApp();

  const [tab, setTab] = useState<'schedule' | 'history'>('schedule');
  const [onlyIt, setOnlyIt] = useState(true);
  const [statusFilter, setStatusFilter] = useState<PmScheduleStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [activePmAsset, setActivePmAsset] = useState<Asset | null>(null);

  const scheduleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.assets
      .map((asset) => {
        const cat = getCategoryById(asset.kategoriId);
        const dept = getDepartmentById(asset.departemenId);
        const pmInfo = computePmStatus(asset);
        const latestRecord = db.pmRecords.find((r) => r.assetId === asset.id);
        return { asset, cat, dept, pmInfo, latestRecord, isIt: isItCategory(cat) };
      })
      .filter((row) => {
        if (onlyIt && !row.isIt) return false;
        if (statusFilter !== 'ALL' && row.pmInfo.status !== statusFilter) return false;
        if (!q) return true;
        return (
          row.asset.kodeAset.toLowerCase().includes(q) ||
          row.asset.namaBarang.toLowerCase().includes(q) ||
          row.asset.picPengguna.toLowerCase().includes(q) ||
          (row.dept?.kode ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.pmInfo.daysRemaining - b.pmInfo.daysRemaining);
  }, [db.assets, db.pmRecords, onlyIt, statusFilter, search, getCategoryById, getDepartmentById]);

  const counts = useMemo(() => {
    const base = db.assets.filter((a) => !onlyIt || isItCategory(getCategoryById(a.kategoriId)));
    const result = { Terlambat: 0, 'Jatuh Tempo': 0, Terjadwal: 0, Selesai: 0 };
    for (const a of base) {
      result[computePmStatus(a).status] += 1;
    }
    return result;
  }, [db.assets, onlyIt, getCategoryById]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.pmRecords.filter((rec) => {
      if (!q) return true;
      return (
        rec.kodeAset.toLowerCase().includes(q) ||
        rec.namaBarang.toLowerCase().includes(q) ||
        rec.teknisiNama.toLowerCase().includes(q) ||
        rec.statusAkhir.toLowerCase().includes(q)
      );
    });
  }, [db.pmRecords, search]);

  const handleExportRecord = (rec: PmRecord) => {
    const asset = db.assets.find((a) => a.id === rec.assetId);
    exportPmChecklistToPdf(
      rec,
      asset,
      asset ? getCategoryById(asset.kategoriId) : undefined,
      asset ? getDepartmentById(asset.departemenId) : undefined,
    );
  };

  const handleEditSchedule = (asset: Asset, currentNext: string) => {
    const input = window.prompt(
      `Masukkan tanggal jadwal PM berikutnya untuk ${asset.kodeAset} (YYYY-MM-DD):`,
      currentNext,
    );
    if (!input) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
      window.alert('Format tanggal harus YYYY-MM-DD, contoh: 2027-06-30');
      return;
    }
    updateAssetPmSchedule(asset.id, input.trim());
  };

  const cards = [
    { label: 'Terlambat', value: counts.Terlambat, icon: AlertTriangle, color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-100' },
    { label: 'Jatuh Tempo', value: counts['Jatuh Tempo'], icon: Clock, color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-100' },
    { label: 'Terjadwal', value: counts.Terjadwal, icon: CalendarClock, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-100' },
    { label: 'Selesai', value: counts.Selesai, icon: CheckCircle2, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Maintenance / Preventive Maintenance (PM)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Jadwal perawatan rutin otomatis setiap 6 bulan sekali untuk aset IT/PC/Laptop, checklist digital, dan export PDF siap cetak.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs self-start">
          <button
            type="button"
            onClick={() => setTab('schedule')}
            className={cn(
              'px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
              tab === 'schedule' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            Jadwal PM
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={cn(
              'px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
              tab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            Hasil Checklist ({db.pmRecords.length})
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={cn('rounded-2xl bg-white border p-4 shadow-xs', c.border)}>
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-medium text-slate-500">{c.label}</span>
                <div className={cn('rounded-xl p-2', c.bg)}>
                  <Icon className={cn('h-4 w-4', c.color)} />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode aset, nama barang, departemen, atau teknisi..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-blue-500 outline-none"
            />
          </div>
          {tab === 'schedule' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyIt}
                  onChange={(e) => setOnlyIt(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Hanya IT/PC/Laptop
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as PmScheduleStatus | 'ALL')}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none"
              >
                <option value="ALL">Semua Status PM</option>
                <option value="Terlambat">Terlambat</option>
                <option value="Jatuh Tempo">Jatuh Tempo</option>
                <option value="Terjadwal">Terjadwal</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          )}
        </div>

        {/* Schedule Tab */}
        {tab === 'schedule' && (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Kode Aset</th>
                  <th className="py-3 px-4 font-semibold">Nama Barang</th>
                  <th className="py-3 px-4 font-semibold">Dept / PIC</th>
                  <th className="py-3 px-4 font-semibold">PM Terakhir</th>
                  <th className="py-3 px-4 font-semibold">Jadwal Berikutnya</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scheduleRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      Tidak ada jadwal PM yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  scheduleRows.map(({ asset, dept, pmInfo, latestRecord }) => (
                    <tr key={asset.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                          {asset.kodeAset}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="font-semibold text-slate-900">{asset.namaBarang}</div>
                        <div className="text-xs text-slate-500">{asset.merekModel}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{dept?.kode ?? '-'}</div>
                        <div className="text-xs text-slate-500">{asset.picPengguna || '-'}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                        {asset.lastPmDate ? formatDateID(asset.lastPmDate) : 'Belum pernah'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 text-xs">
                          {formatDateID(pmInfo.nextDate)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {pmInfo.daysRemaining < 0
                            ? `Lewat ${Math.abs(pmInfo.daysRemaining)} hari`
                            : pmInfo.daysRemaining === 0
                              ? 'Hari ini'
                              : `${pmInfo.daysRemaining} hari lagi`}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PmStatusBadge status={pmInfo.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {latestRecord && (
                            <button
                              type="button"
                              onClick={() => handleExportRecord(latestRecord)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                              title="Download PDF Hasil PM Terakhir"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              PDF
                            </button>
                          )}
                          {canInputEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEditSchedule(asset, pmInfo.nextDate)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                                title="Ubah Tanggal Jadwal"
                              >
                                <Wrench className="h-3.5 w-3.5" />
                                Jadwal
                              </button>
                              <button
                                type="button"
                                onClick={() => setActivePmAsset(asset)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                              >
                                <ClipboardCheck className="h-3.5 w-3.5" />
                                Checklist PM
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* History Tab */}
        {tab === 'history' && (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Tanggal PM</th>
                  <th className="py-3 px-4 font-semibold">Aset</th>
                  <th className="py-3 px-4 font-semibold">Status Akhir</th>
                  <th className="py-3 px-4 font-semibold">Teknisi IT</th>
                  <th className="py-3 px-4 font-semibold">Jadwal Berikutnya</th>
                  <th className="py-3 px-4 font-semibold text-right">Laporan PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      Belum ada hasil checklist PM yang tersimpan.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-700">
                        {formatDateID(rec.tanggalPm)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {rec.kodeAset}
                        </div>
                        <div className="text-xs text-slate-500">{rec.namaBarang}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
                            rec.statusAkhir === 'Normal / Siap Pakai'
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                              : rec.statusAkhir === 'Perlu Tindak Lanjut'
                                ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
                                : 'bg-rose-50 text-rose-700 ring-rose-600/20',
                          )}
                        >
                          {rec.statusAkhir}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-700">
                        {rec.teknisiNama}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                        {formatDateID(rec.nextPmDate)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => handleExportRecord(rec)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          Export PDF (1 Hal)
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PmChecklistModal asset={activePmAsset} onClose={() => setActivePmAsset(null)} />
    </div>
  );
};
