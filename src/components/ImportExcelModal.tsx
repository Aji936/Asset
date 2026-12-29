import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useApp, type BulkAssetImportRow } from '../context/AppContext';
import { downloadAssetImportTemplate, parseAssetImportFile } from '../utils/excel';
import { Modal } from './ui/Modal';

interface ImportExcelModalProps {
  open: boolean;
  onClose: () => void;
}

export const ImportExcelModal: React.FC<ImportExcelModalProps> = ({ open, onClose }) => {
  const { importAssetsBulk } = useApp();
  const [rows, setRows] = useState<BulkAssetImportRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const resetState = () => {
    setRows([]);
    setFileName('');
    setError('');
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      const parsed = await parseAssetImportFile(file);
      if (parsed.length === 0) {
        setError('File tidak berisi baris data yang valid.');
        setRows([]);
      } else {
        setFileName(file.name);
        setRows(parsed);
      }
    } catch {
      setError('Gagal membaca file. Pastikan format file adalah .xlsx, .xls, atau .csv yang valid.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = () => {
    const res = importAssetsBulk(rows);
    if (!res.ok) {
      setError(res.error ?? 'Import gagal.');
      return;
    }
    handleClose();
  };

  const validCount = rows.filter(
    (r) => (r.namaBarang ?? '').trim() !== '' || (r.brand ?? '').trim() !== '' || (r.typeSpec ?? '').trim() !== '',
  ).length;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Data Aset dari Excel"
      subtitle="Upload file .xlsx atau .csv untuk menambahkan banyak aset sekaligus."
      size="lg"
    >
      <div className="space-y-4">
        {/* Template download card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
          <div className="flex items-start gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-emerald-900">
                Gunakan Template Excel Resmi
              </div>
              <p className="text-xs text-emerald-800/80 mt-0.5">
                Kode Aset akan di-generate otomatis sesuai kategori. Kategori IT otomatis mendapat jadwal PM +6 bulan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={downloadAssetImportTemplate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
          >
            <Download className="h-4 w-4" />
            Download Template Excel
          </button>
        </div>

        {/* File upload */}
        <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 p-6 text-center cursor-pointer transition-colors">
          <Upload className="h-8 w-8 text-slate-400" />
          <div className="text-sm font-semibold text-slate-700">
            {loading
              ? 'Membaca file...'
              : fileName
                ? `File terpilih: ${fileName}`
                : 'Klik untuk memilih file Excel (.xlsx / .csv)'}
          </div>
          <div className="text-xs text-slate-500">
            Kolom wajib: Nama Barang atau Brand/Type. Kolom opsional: Code List, Category (11/12/33/44/55), Serial Number, Location, Tanggal Pembelian, Harga Pembelian, Kondisi, Status, PIC.
          </div>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => void handleFileChange(e)}
          />
        </label>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Preview */}
        {rows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {validCount} baris valid siap diimport (dari {rows.length} baris)
              </span>
              <button
                type="button"
                onClick={resetState}
                className="text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Ganti file
              </button>
            </div>
            <div className="max-h-56 overflow-auto border border-slate-200 rounded-xl custom-scrollbar">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Code List</th>
                    <th className="py-2 px-3">Category</th>
                    <th className="py-2 px-3">Brand</th>
                    <th className="py-2 px-3">Type / Spec</th>
                    <th className="py-2 px-3">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 20).map((r, idx) => {
                    const hasName =
                      (r.namaBarang ?? '').trim() !== '' ||
                      (r.brand ?? '').trim() !== '' ||
                      (r.typeSpec ?? '').trim() !== '';
                    return (
                      <tr key={idx} className={!hasName ? 'bg-rose-50/60' : ''}>
                        <td className="py-1.5 px-3 text-slate-400">{idx + 1}</td>
                        <td className="py-1.5 px-3 font-mono font-semibold">{r.codeList || '(auto)'}</td>
                        <td className="py-1.5 px-3">{r.kategori || '-'}</td>
                        <td className="py-1.5 px-3 font-medium text-slate-900">
                          {r.brand || r.namaBarang || (
                            <span className="text-rose-600 italic">(Kosong - dilewati)</span>
                          )}
                        </td>
                        <td className="py-1.5 px-3">{r.typeSpec || '-'}</td>
                        <td className="py-1.5 px-3">{r.location || r.departemen || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {rows.length > 20 && (
              <p className="text-[11px] text-slate-400">
                Menampilkan 20 baris pertama dari total {rows.length} baris.
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleCommit}
            disabled={validCount === 0}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed px-5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            Import {validCount > 0 ? `(${validCount} Aset)` : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
};
