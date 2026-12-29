import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardPlus,
  RefreshCw,
  ScanBarcode,
  Search,
} from 'lucide-react';
import { AssetDetailModal } from '../components/AssetDetailModal';
import { AssetFormModal } from '../components/AssetFormModal';
import { PmChecklistModal } from '../components/PmChecklistModal';
import { QrLabelModal } from '../components/QrLabelModal';
import { useApp, type AssetInput } from '../context/AppContext';
import type { Asset, AssetCondition, AssetStatus, PageRoute } from '../types';
import { cn, formatRupiah } from '../utils/format';

interface NewAssetPageProps {
  onNavigate: (page: PageRoute) => void;
}

const CONDITIONS: AssetCondition[] = ['Baik', 'Rusak Ringan', 'Rusak Berat'];
const STATUSES: AssetStatus[] = ['Tersedia', 'Digunakan', 'Maintenance', 'Disposed'];

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
];

export const NewAssetPage: React.FC<NewAssetPageProps> = ({ onNavigate }) => {
  const { db, canInputEdit, addAsset, previewNextAssetCode, notify } = useApp();

  const [mode, setMode] = useState<'manual' | 'scan'>('manual');
  const [form, setForm] = useState<AssetInput>(() => {
    const firstCat = db.categories[0]?.id ?? '';
    return {
      kodeAset: previewNextAssetCode(firstCat),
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
    };
  });
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  // Scan state
  const [manualScanCode, setManualScanCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerId = 'assetflow-new-asset-barcode-reader';

  // Modals for found asset
  const [foundAsset, setFoundAsset] = useState<Asset | null>(null);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [pmAsset, setPmAsset] = useState<Asset | null>(null);
  const [labelAsset, setLabelAsset] = useState<Asset | null>(null);

  const stopScanner = useCallback(async () => {
    const instance = scannerRef.current;
    if (instance) {
      try {
        if (instance.isScanning) await instance.stop();
        instance.clear();
      } catch {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, [stopScanner]);

  const handleScannedCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      const lower = code.toLowerCase();
      const existing = db.assets.find(
        (a) =>
          a.kodeAset.toLowerCase() === lower ||
          (a.serialNumber && a.serialNumber !== '-' && a.serialNumber.toLowerCase() === lower),
      );
      if (existing) {
        notify(`Aset ditemukan: ${existing.kodeAset} — ${existing.namaBarang}`, 'success');
        setFoundAsset(existing);
      } else {
        notify(`Aset dengan kode ${code} belum terdaftar`, 'info');
        setForm((prev) => ({ ...prev, kodeAset: code }));
        setSavedNotice('');
        setMode('manual');
      }
    },
    [db.assets, notify],
  );

  const startScanner = async () => {
    setCameraError('');
    try {
      await stopScanner();
      const instance = new Html5Qrcode(readerId, {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
      scannerRef.current = instance;
      setScanning(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 180 } },
        (decodedText) => {
          void stopScanner();
          handleScannedCode(decodedText);
        },
        () => {
          // ignore per-frame decode errors
        },
      );
    } catch {
      setScanning(false);
      setCameraError(
        'Kamera tidak dapat diakses. Pastikan izin kamera diizinkan di browser/HP Android, atau masukkan kode barcode/QR secara manual di bawah.',
      );
    }
  };

  const handleModeSwitch = (nextMode: 'manual' | 'scan') => {
    if (nextMode === 'manual') void stopScanner();
    setMode(nextMode);
  };

  const handleCategoryChange = (catId: string) => {
    setForm((prev) => ({
      ...prev,
      kategoriId: catId,
      kodeAset: previewNextAssetCode(catId),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice('');
    const result = addAsset(form);
    if (!result.ok) {
      setError(result.error ?? 'Gagal menyimpan aset baru.');
      return;
    }
    const nextCode = previewNextAssetCode(form.kategoriId);
    setSavedNotice(`Aset "${form.kodeAset}" berhasil disimpan!`);
    setForm((prev) => ({
      ...prev,
      kodeAset: nextCode,
      namaBarang: '',
      brand: '',
      typeSpec: '',
      serialNumber: '',
      hargaPembelian: 0,
      picPengguna: '',
      keterangan: '',
    }));
  };

  if (!canInputEdit) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl bg-white border border-slate-200 p-8 text-center shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Akses Dibatasi</h2>
        <p className="text-sm text-slate-500 mt-1">
          Akun Viewer (View Only) tidak memiliki izin untuk menginput aset baru.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Input Aset Baru
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tambahkan aset baru secara manual atau scan Barcode 1D / QR Code langsung dari fisik barang.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs self-start">
          <button
            type="button"
            onClick={() => handleModeSwitch('manual')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
              mode === 'manual' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <ClipboardPlus className="h-4 w-4" />
            Input Manual
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('scan')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
              mode === 'scan' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <ScanBarcode className="h-4 w-4" />
            Scan Barcode / QR
          </button>
        </div>
      </div>

      {/* OPSI A: INPUT MANUAL */}
      {mode === 'manual' && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4"
        >
          {savedNotice && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              <span className="inline-flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {savedNotice}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="text-xs font-semibold text-emerald-700 underline cursor-pointer"
              >
                Lihat Daftar Aset
              </button>
            </div>
          )}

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
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 outline-none"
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
                Code List (Auto / Manual / Hasil Scan) <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.kodeAset ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, kodeAset: e.target.value }))}
                  placeholder="Contoh: 11-006"
                  className="flex-1 rounded-xl border border-blue-300 bg-blue-50/40 px-3.5 py-2.5 text-sm font-mono font-bold text-blue-800 focus:bg-white focus:border-blue-500 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, kodeAset: previewNextAssetCode(f.kategoriId) }))
                  }
                  title="Generate ulang kode otomatis"
                  className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 text-slate-600 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Barang <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.namaBarang}
                onChange={(e) => setForm((f) => ({ ...f, namaBarang: e.target.value }))}
                placeholder="Contoh: Laptop Dell Latitude 5440"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Brand (Merek) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                placeholder="Contoh: Dell, Lenovo, Mitutoyo, Toyota"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Type / Specification <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.typeSpec}
                onChange={(e) => setForm((f) => ({ ...f, typeSpec: e.target.value }))}
                placeholder="Contoh: Core i7 / 16GB RAM / 512GB SSD"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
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
                placeholder="Opsional"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-blue-500 outline-none"
              />
            </div>
          </div>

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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
              >
                {db.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.kode} — {d.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Pembelian
              </label>
              <input
                type="date"
                value={form.tanggalBeli}
                onChange={(e) => setForm((f) => ({ ...f, tanggalBeli: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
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
                placeholder="Contoh: 15000000"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 outline-none"
              />
              {form.hargaPembelian > 0 && (
                <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                  {formatRupiah(form.hargaPembelian)}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kondisi</label>
              <select
                value={form.kondisi}
                onChange={(e) => setForm((f) => ({ ...f, kondisi: e.target.value as AssetCondition }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none"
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
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as AssetStatus }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none"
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
                placeholder="Nama pengguna"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Keterangan</label>
            <textarea
              rows={2}
              value={form.keterangan}
              onChange={(e) => setForm((f) => ({ ...f, keterangan: e.target.value }))}
              placeholder="Catatan tambahan aset..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleModeSwitch('scan')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 cursor-pointer"
            >
              <ScanBarcode className="h-4 w-4 text-blue-600" />
              Scan Barcode/QR
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
            >
              <ClipboardPlus className="h-4 w-4" />
              Simpan Aset Baru
            </button>
          </div>
        </form>
      )}

      {/* OPSI B: SCAN BARCODE 1D / QR CODE */}
      {mode === 'scan' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Kamera Scanner (Barcode 1D &amp; QR Code)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mendukung Code 128, Code 39, EAN-13, EAN-8, UPC, ITF, Data Matrix, dan QR Code.
                </p>
              </div>
              {!scanning ? (
                <button
                  type="button"
                  onClick={() => void startScanner()}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  Aktifkan Kamera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void stopScanner()}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <CameraOff className="h-4 w-4" />
                  Hentikan
                </button>
              )}
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-slate-900 min-h-[260px] flex items-center justify-center">
              <div id={readerId} className="w-full" />
              {!scanning && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 p-6 text-center">
                  <ScanBarcode className="h-12 w-12 text-slate-500 mb-3" />
                  <p className="text-sm font-medium text-white">Siap Memindai Barcode / QR</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Jika aset <strong>sudah terdaftar</strong>, detail aset langsung terbuka. Jika <strong>belum terdaftar</strong>, form Input Manual terbuka dengan Code List otomatis terisi.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800">
                {cameraError}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-3">
            <div className="text-sm font-semibold text-slate-800">
              Simulasi / Ketik Hasil Scan Barcode atau QR
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScannedCode(manualScanCode);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={manualScanCode}
                  onChange={(e) => setManualScanCode(e.target.value)}
                  placeholder="Contoh: 11-001 (sudah ada) atau 11-999 (belum terdaftar)"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm font-mono focus:border-blue-500 outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold cursor-pointer shrink-0"
              >
                Proses Kode
              </button>
            </form>
          </div>
        </div>
      )}

      <AssetDetailModal
        asset={foundAsset}
        onClose={() => setFoundAsset(null)}
        onEdit={(a) => setEditingAsset(a)}
        onStartPm={(a) => setPmAsset(a)}
        onPrintLabel={(a) => setLabelAsset(a)}
      />

      <AssetFormModal
        open={Boolean(editingAsset)}
        onClose={() => setEditingAsset(null)}
        editingAsset={editingAsset}
      />

      <PmChecklistModal asset={pmAsset} onClose={() => setPmAsset(null)} />

      <QrLabelModal
        open={Boolean(labelAsset)}
        onClose={() => setLabelAsset(null)}
        assets={labelAsset ? [labelAsset] : []}
      />
    </div>
  );
};
