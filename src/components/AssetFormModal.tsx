import React, { useEffect, useState } from 'react';
import { useApp, type AssetInput } from '../context/AppContext';
import type { Asset, AssetCondition, AssetStatus } from '../types';
import { Modal } from './ui/Modal';

interface AssetFormModalProps {
  open: boolean;
  onClose: () => void;
  editingAsset: Asset | null;
}

const CONDITIONS: AssetCondition[] = ['Baik', 'Rusak Ringan', 'Rusak Berat'];
const STATUSES: AssetStatus[] = ['Tersedia', 'Digunakan', 'Maintenance', 'Disposed'];

export const AssetFormModal: React.FC<AssetFormModalProps> = ({
  open,
  onClose,
  editingAsset,
}) => {
  const { db, addAsset, updateAsset, previewNextAssetCode } = useApp();

  const [form, setForm] = useState<AssetInput>({
    namaBarang: '',
    kategoriId: db.categories[0]?.id ?? '',
    merekModel: '',
    serialNumber: '',
    tanggalBeli: new Date().toISOString().slice(0, 10),
    kondisi: 'Baik',
    status: 'Tersedia',
    departemenId: db.departments[0]?.id ?? '',
    picPengguna: '',
    keterangan: '',
    catatanPerubahan: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingAsset) {
      setForm({
        namaBarang: editingAsset.namaBarang,
        kategoriId: editingAsset.kategoriId,
        merekModel: editingAsset.merekModel === '-' ? '' : editingAsset.merekModel,
        serialNumber: editingAsset.serialNumber === '-' ? '' : editingAsset.serialNumber,
        tanggalBeli: editingAsset.tanggalBeli,
        kondisi: editingAsset.kondisi,
        status: editingAsset.status,
        departemenId: editingAsset.departemenId,
        picPengguna: editingAsset.picPengguna === '-' ? '' : editingAsset.picPengguna,
        keterangan: editingAsset.keterangan,
        catatanPerubahan: '',
      });
    } else {
      setForm({
        namaBarang: '',
        kategoriId: db.categories[0]?.id ?? '',
        merekModel: '',
        serialNumber: '',
        tanggalBeli: new Date().toISOString().slice(0, 10),
        kondisi: 'Baik',
        status: 'Tersedia',
        departemenId: db.departments[0]?.id ?? '',
        picPengguna: '',
        keterangan: '',
        catatanPerubahan: '',
      });
    }
  }, [open, editingAsset, db.categories, db.departments]);

  const displayedCode = editingAsset
    ? editingAsset.kodeAset
    : previewNextAssetCode(form.kategoriId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = editingAsset
      ? updateAsset(editingAsset.id, form)
      : addAsset(form);

    if (!result.ok) {
      setError(result.error ?? 'Terjadi kesalahan saat menyimpan aset.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingAsset ? `Edit Aset — ${editingAsset.kodeAset}` : 'Tambah Aset Baru'}
      subtitle={
        editingAsset
          ? 'Perubahan status, kondisi, atau mutasi akan otomatis dicatat ke Riwayat Aset.'
          : 'Kode aset akan dibuat otomatis berdasarkan prefix kategori.'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Auto Kode Aset preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kategori Aset <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.kategoriId}
              disabled={Boolean(editingAsset)}
              onChange={(e) => setForm((f) => ({ ...f, kategoriId: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none disabled:bg-slate-100 disabled:text-slate-500"
              required
            >
              {db.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nama} ({cat.prefix})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kode Aset (Otomatis)
            </label>
            <div className="w-full rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-3.5 py-2.5 text-sm font-mono font-bold text-blue-700">
              {displayedCode}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nama Barang <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.namaBarang}
            onChange={(e) => setForm((f) => ({ ...f, namaBarang: e.target.value }))}
            placeholder="Contoh: Laptop Dell Latitude 5440"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Merek / Model
            </label>
            <input
              type="text"
              value={form.merekModel}
              onChange={(e) => setForm((f) => ({ ...f, merekModel: e.target.value }))}
              placeholder="Contoh: Dell Latitude 5440 i7"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Serial Number
            </label>
            <input
              type="text"
              value={form.serialNumber}
              onChange={(e) => setForm((f) => ({ ...f, serialNumber: e.target.value }))}
              placeholder="Contoh: SN-8821-XYZ"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Beli
            </label>
            <input
              type="date"
              value={form.tanggalBeli}
              onChange={(e) => setForm((f) => ({ ...f, tanggalBeli: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kondisi
            </label>
            <select
              value={form.kondisi}
              onChange={(e) =>
                setForm((f) => ({ ...f, kondisi: e.target.value as AssetCondition }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as AssetStatus }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Departemen <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.departemenId}
              onChange={(e) => setForm((f) => ({ ...f, departemenId: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              required
            >
              {db.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.kode} — {d.nama}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              PIC / Pengguna
            </label>
            <input
              type="text"
              value={form.picPengguna}
              onChange={(e) => setForm((f) => ({ ...f, picPengguna: e.target.value }))}
              placeholder="Contoh: Rizky Pratama"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Keterangan
          </label>
          <textarea
            rows={2}
            value={form.keterangan}
            onChange={(e) => setForm((f) => ({ ...f, keterangan: e.target.value }))}
            placeholder="Catatan lokasi, spesifikasi tambahan, masa garansi, dsb."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
          />
        </div>

        {editingAsset && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Perubahan (opsional — tampil di Riwayat Aset)
            </label>
            <input
              type="text"
              value={form.catatanPerubahan ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, catatanPerubahan: e.target.value }))}
              placeholder="Contoh: Selesai ganti SSD / Mutasi ke tim QA"
              className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer"
          >
            {editingAsset ? 'Simpan Perubahan' : 'Simpan Aset'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
