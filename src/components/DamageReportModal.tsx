import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Asset } from '../types';
import { Modal } from './ui/Modal';

interface DamageReportModalProps {
  asset: Asset | null;
  onClose: () => void;
}

export const DamageReportModal: React.FC<DamageReportModalProps> = ({ asset, onClose }) => {
  const { reportAssetDamage } = useApp();
  const [deskripsi, setDeskripsi] = useState('');
  const [setMaintenance, setSetMaintenance] = useState(true);
  const [error, setError] = useState('');

  if (!asset) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = reportAssetDamage(asset.id, deskripsi, setMaintenance);
    if (!res.ok) {
      setError(res.error ?? 'Gagal mengirim laporan.');
      return;
    }
    setDeskripsi('');
    setSetMaintenance(true);
    onClose();
  };

  return (
    <Modal
      open={Boolean(asset)}
      onClose={onClose}
      title="Lapor Kerusakan Aset"
      subtitle={`${asset.kodeAset} — ${asset.namaBarang}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Laporan ini akan langsung tercatat ke Riwayat Aset untuk ditindaklanjuti oleh tim GA/IT.</span>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Deskripsi Kerusakan / Kendala <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={3}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Contoh: Layar berkedip, tombol Enter tidak berfungsi, atau adaptor panas..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
            required
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={setMaintenance}
            onChange={(e) => setSetMaintenance(e.target.checked)}
            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Ubah status aset menjadi <strong>Maintenance</strong> & kondisi <strong>Rusak Ringan</strong></span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            Kirim Laporan
          </button>
        </div>
      </form>
    </Modal>
  );
};
