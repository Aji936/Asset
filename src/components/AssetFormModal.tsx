import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useApp, type AssetInput } from '../context/AppContext';
import type { Asset, AssetCondition, AssetStatus } from '../types';
import { formatRupiah } from '../utils/format';
import { Modal } from './ui/Modal';

interface AssetFormModalProps {
  open: boolean;
  onClose: () => void;
  editingAsset: Asset | null;
  initialCode?: string;
}

const CONDITIONS: AssetCondition[] = ['Baik', 'Rusak Ringan', 'Rusak Berat'];
const STATUSES: AssetStatus[] = ['Tersedia', 'Digunakan', 'Maintenance', 'Disposed'];

export const AssetFormModal: React.FC<AssetFormModalProps> = ({
  open,
  onClose,
  editingAsset,
  initialCode,
}) => {
  const { db, addAsset, updateAsset, previewNextAssetCode } = useApp();

  const [form, setForm] = useState<AssetInput>({
    kodeAset: '',
    namaBarang: '',
    kategoriId: db.categories[0]?.id ?? '',
    brand: '',
    typeSpec: '',
    serialNumber: '',
    location: '',
    tanggalBeli: new Date().toISOString().slice(0, 10),
    hargaPembelian: 0,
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
        kodeAset: editingAsset.kodeAset,
        namaBarang: editingAsset.namaBarang,
        kategoriId: editingAsset.kategoriId,
        brand: editingAsset.brand === '-' ? '' : editingAsset.brand,
        typeSpec: editingAsset.typeSpec === '-' ? '' : editingAsset.typeSpec,
        serialNumber: editingAsset.serialNumber === '-' ? '' : editingAsset.serialNumber,
        location: editingAsset.location === '-' ? '' : editingAsset.location,
        tanggalBeli: editingAsset.tanggalBeli,
        hargaPembelian: editingAsset.hargaPembelian ?? 0,
        kondisi: editingAsset.kondisi,
        status: editingAsset.status,
        departemenId: editingAsset.departemenId,
        picPengguna: editingAsset.picPengguna === '-' ? '' : editingAsset.picPengguna,
        keterangan: editingAsset.keterangan,
        catatanPerubahan: '',
      });
    } else {
      const firstCat = db.categories[0]?.id ?? '';
      setForm({
        kodeAset: initialCode?.trim() || previewNextAssetCode(firstCat),
        namaBarang: '',
        kategoriId: firstCat,
        brand: '',
        typeSpec: '',
        serialNumber: '',
        location: '',
        tanggalBeli: new Date().toISOString().slice(0, 10),
        hargaPembelian: 0,
        kondisi: 'Baik',
        status: 'Tersedia',
        departemenId: db.departments[0]?.id ?? '',
        picPengguna: '',
        keterangan: '',
        catatanPerubahan: '',
      });
    }
  }, [open, editingAsset, initialCode, db.categories, db.departments, previewNextAssetCode]);

  const handleCategoryChange = (newCatId: string) => {
    setForm((f) => ({
      ...f,
      kategoriId: newCatId,
      kodeAset: editingAsset ? f.kodeAset : previewNextAssetCode(newCatId),
    }));
  };

  const handleRegenerateCode = () => {
    setForm((f) => ({ ...f, kodeAset: previewNextAssetCode(f.kategoriId) }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = editingAsset ? updateAsset(editingAsset.id, form) : addAsset(form);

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
          ? 'Perubahan identitas, status, kondisi, atau mutasi otomatis dicatat ke Riwayat Aset.'
          : 'Code List di-generate otomatis sesuai kode kategori (11/12/33/44/55) dan dapat diedit manual.'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Category & Code List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.kategoriId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              required
            >
              {db.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.prefix.replace(/-$/, '')} — {cat.nama}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Code List (Auto / Editable) <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.kodeAset ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, kodeAset: e.target.value }))}
                placeholder="Contoh: 11-001"
                className="flex-1 rounded-xl border border-blue-300 bg-blue-50/40 px-3.5 py-2.5 text-sm font-mono font-bold text-blue-800 focus:bg-white focus:border-blue-500 outline-none"
                required
              />
              <button
                type="button"
                onClick={handleRegenerateCode}
                title="Generate ulang kode otomatis"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 text-slate-600 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Nama Barang */}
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

        {/* Brand & Type/Specification */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Brand (Merek) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.brand}
              onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
              placeholder="Contoh: Dell, Lenovo, Mitutoyo, Toyota"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              required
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

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Type / Specification <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.typeSpec}
            onChange={(e) => setForm((f) => ({ ...f, typeSpec: e.target.value }))}
            placeholder="Contoh: Latitude 5440 / Core i7 / 16GB RAM / 512GB SSD"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            required
          />
        </div>

        {/* Location & Department */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Location (Lokasi Penempatan) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="Contoh: Gedung Kantor Lt. 2 — Ruang ENG"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Departemen
            </label>
            <select
              value={form.departemenId}
              onChange={(e) => setForm((f) => ({ ...f, departemenId: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            >
              {db.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.kode} — {d.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tanggal Pembelian & Harga Pembelian */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Pembelian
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
              Harga Pembelian (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.hargaPembelian || ''}
              onChange={(e) =>
                setForm((f) => ({ ...f, hargaPembelian: Number(e.target.value || 0) }))
              }
              placeholder="Contoh: 18500000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
            {form.hargaPembelian > 0 && (
              <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                {formatRupiah(form.hargaPembelian)}
              </p>
            )}
          </div>
        </div>

        {/* Kondisi, Status, PIC */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kondisi</label>
            <select
              value={form.kondisi}
              onChange={(e) =>
                setForm((f) => ({ ...f, kondisi: e.target.value as AssetCondition }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 outline-none"
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as AssetStatus }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 outline-none"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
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
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Keterangan</label>
          <textarea
            rows={2}
            value={form.keterangan}
            onChange={(e) => setForm((f) => ({ ...f, keterangan: e.target.value }))}
            placeholder="Catatan tambahan, masa garansi, dsb."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 outline-none resize-none"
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
              placeholder="Contoh: Mutasi ke Gudang IT / Update harga pembelian"
              className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 outline-none"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
          >
            {editingAsset ? 'Simpan Perubahan' : 'Simpan Aset'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
