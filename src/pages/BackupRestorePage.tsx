import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileCode2,
  FileJson,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppDatabase } from '../types';
import {
  exportDatabaseAsJson,
  exportDatabaseAsSql,
  parseBackupJsonFile,
} from '../utils/backup';
import { formatDateTimeID } from '../utils/format';

export const BackupRestorePage: React.FC = () => {
  const { db, restoreDatabase, resetDemoData } = useApp();
  const [preview, setPreview] = useState<{ data: AppDatabase; exportedAt?: string; fileName: string } | null>(null);
  const [error, setError] = useState('');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPreview(null);
    const result = await parseBackupJsonFile(file);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPreview({
      data: result.data,
      exportedAt: result.exportedAt,
      fileName: file.name,
    });
  };

  const handleRestore = () => {
    if (!preview) return;
    const confirmed = window.confirm(
      `Restore database dari "${preview.fileName}"? Data saat ini akan digantikan oleh data dari file backup tersebut.`,
    );
    if (!confirmed) return;
    const res = restoreDatabase(preview.data);
    if (!res.ok) {
      setError(res.error ?? 'Gagal melakukan restore.');
      return;
    }
    setPreview(null);
  };

  const stats = [
    { label: 'Data Aset', value: db.assets.length },
    { label: 'Riwayat Mutasi', value: db.logs.length },
    { label: 'Checklist PM', value: db.pmRecords.length },
    { label: 'Kategori', value: db.categories.length },
    { label: 'Departemen', value: db.departments.length },
    { label: 'Users', value: db.users.length },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Backup &amp; Restore Database
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Cadangkan seluruh data aset, riwayat mutasi, dan checklist PM ke file `.json` atau `.sql` serta pulihkan kapan saja (khusus Admin).
        </p>
      </div>

      {/* Live DB summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs text-center"
          >
            <div className="text-2xl font-bold text-slate-900">{s.value}</div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Backup Card */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Download className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Export / Backup Database</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Gunakan format <strong>.json</strong> untuk restore langsung di aplikasi, atau <strong>.sql</strong> untuk arsip/migrasi ke database server (PostgreSQL/MySQL/SQLite).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => exportDatabaseAsJson(db)}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <FileJson className="h-4.5 w-4.5" />
            Download Backup (.json)
          </button>
          <button
            type="button"
            onClick={() => exportDatabaseAsSql(db)}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-3 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <FileCode2 className="h-4.5 w-4.5" />
            Download Dump (.sql)
          </button>
        </div>
      </div>

      {/* Restore Card */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Restore Database dari File Backup</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Pilih file cadangan <strong>.json</strong> hasil export AssetFlow. Disarankan melakukan backup data saat ini sebelum restore.
            </p>
          </div>
        </div>

        <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-emerald-50/40 hover:border-emerald-400 p-6 text-center cursor-pointer transition-colors">
          <Upload className="h-7 w-7 text-slate-400" />
          <span className="text-sm font-semibold text-slate-700">
            {preview ? `File terpilih: ${preview.fileName}` : 'Klik untuk memilih file Backup (.json)'}
          </span>
          <span className="text-xs text-slate-500">Hanya menerima file .json hasil backup AssetFlow</span>
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => void handleFileSelect(e)}
          />
        </label>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {preview && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-700" />
              File Backup Valid — Siap Dipulihkan
            </div>
            {preview.exportedAt && (
              <p className="text-xs text-emerald-800">
                Waktu backup: <strong>{formatDateTimeID(preview.exportedAt)}</strong>
              </p>
            )}
            <div className="flex flex-wrap gap-2 text-xs text-emerald-900">
              <span className="bg-white/80 rounded-lg px-2.5 py-1 border border-emerald-200">
                {preview.data.assets.length} Aset
              </span>
              <span className="bg-white/80 rounded-lg px-2.5 py-1 border border-emerald-200">
                {preview.data.logs.length} Riwayat
              </span>
              <span className="bg-white/80 rounded-lg px-2.5 py-1 border border-emerald-200">
                {preview.data.pmRecords.length} Checklist PM
              </span>
              <span className="bg-white/80 rounded-lg px-2.5 py-1 border border-emerald-200">
                {preview.data.users.length} Users
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleRestore}
                className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Pulihkan Database Sekarang
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Danger / Reset Zone */}
      <div className="rounded-2xl bg-white border border-rose-200 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-rose-800">Reset ke Data Demo Awal</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Mengembalikan seluruh data inventaris ke kondisi awal bawaan aplikasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Yakin reset seluruh data ke data demo awal?')) {
              resetDemoData();
            }
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-4 py-2 text-xs font-semibold text-rose-700 cursor-pointer shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Data Demo
        </button>
      </div>
    </div>
  );
};
