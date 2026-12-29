import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, CameraOff, ClipboardPlus, ScanBarcode, Search } from 'lucide-react';
import { AssetDetailModal } from '../components/AssetDetailModal';
import { AssetFormModal } from '../components/AssetFormModal';
import { DamageReportModal } from '../components/DamageReportModal';
import { PmChecklistModal } from '../components/PmChecklistModal';
import { QrLabelModal } from '../components/QrLabelModal';
import { useApp } from '../context/AppContext';
import type { Asset } from '../types';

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

export const ScanQrPage: React.FC = () => {
  const { db, canInputEdit, notify } = useApp();
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [notFoundCode, setNotFoundCode] = useState('');

  const [foundAsset, setFoundAsset] = useState<Asset | null>(null);
  const [labelAsset, setLabelAsset] = useState<Asset | null>(null);
  const [pmAsset, setPmAsset] = useState<Asset | null>(null);
  const [damageAsset, setDamageAsset] = useState<Asset | null>(null);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [createWithCode, setCreateWithCode] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerId = 'assetflow-qr-reader';

  const lookupCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      const lower = code.toLowerCase();
      const asset = db.assets.find(
        (a) =>
          a.kodeAset.toLowerCase() === lower ||
          (a.serialNumber && a.serialNumber !== '-' && a.serialNumber.toLowerCase() === lower),
      );
      if (asset) {
        setNotFoundCode('');
        setFoundAsset(asset);
        notify(`Aset ditemukan: ${asset.kodeAset} — ${asset.namaBarang}`, 'success');
      } else {
        setNotFoundCode(code);
        notify(`Aset dengan kode ${code} belum terdaftar`, 'info');
        if (canInputEdit) {
          setEditingAsset(null);
          setCreateWithCode(code);
        }
      }
    },
    [db.assets, canInputEdit, notify],
  );

  const stopScanner = useCallback(async () => {
    const instance = scannerRef.current;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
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
          lookupCode(decodedText);
        },
        () => {
          // ignore per-frame decode errors
        },
      );
    } catch {
      setScanning(false);
      setCameraError(
        'Kamera tidak dapat diakses. Pastikan izin kamera diberikan (HTTPS / localhost / APK Android), atau gunakan pencarian kode manual di bawah.',
      );
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupCode(manualCode);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Scan Barcode / QR Code Aset
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Mendukung Barcode 1D (Code 128, EAN, dsb.) maupun QR Code. Arahkan kamera ke label aset atau ketik kode manual.
        </p>
      </div>

      {/* Camera Scanner Card */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <ScanBarcode className="h-4 w-4 text-blue-600" />
            Pemindai Kamera (1D &amp; QR)
          </div>
          {!scanning ? (
            <button
              type="button"
              onClick={() => void startScanner()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              <Camera className="h-4 w-4" />
              Aktifkan Kamera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void stopScanner()}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer transition-colors"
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
              <p className="text-sm font-medium text-white">Kamera belum aktif</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Tekan &quot;Aktifkan Kamera&quot; untuk memindai Barcode 1D atau QR Code pada fisik aset.
              </p>
            </div>
          )}
        </div>

        {cameraError && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800">
            {cameraError}
          </div>
        )}

        {notFoundCode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs sm:text-sm text-amber-900">
            <span>
              Aset dengan kode <strong className="font-mono">{notFoundCode}</strong> belum terdaftar di database.
            </span>
            {canInputEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditingAsset(null);
                  setCreateWithCode(notFoundCode);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <ClipboardPlus className="h-3.5 w-3.5" />
                Daftarkan Sekarang
              </button>
            )}
          </div>
        )}
      </div>

      {/* Manual Lookup */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="text-sm font-semibold text-slate-800">Cari Code List / Barcode Manual</div>
        <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Contoh: 11-001 atau 12-001"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm font-mono text-slate-900 placeholder:font-sans focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold cursor-pointer transition-colors shrink-0"
          >
            Cek Aset
          </button>
        </form>

        <div>
          <p className="text-xs text-slate-500 mb-2">Atau pilih cepat untuk simulasi hasil scan:</p>
          <div className="flex flex-wrap gap-2">
            {db.assets.slice(0, 6).map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => lookupCode(asset.kodeAset)}
                className="font-mono text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 px-2.5 py-1.5 text-slate-700 transition-colors cursor-pointer"
              >
                {asset.kodeAset}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AssetDetailModal
        asset={foundAsset}
        onClose={() => setFoundAsset(null)}
        onEdit={canInputEdit ? (a) => setEditingAsset(a) : undefined}
        onPrintLabel={canInputEdit ? (a) => setLabelAsset(a) : undefined}
        onStartPm={canInputEdit ? (a) => setPmAsset(a) : undefined}
        onReportDamage={canInputEdit ? (a) => setDamageAsset(a) : undefined}
      />

      <AssetFormModal
        open={Boolean(editingAsset) || Boolean(createWithCode)}
        onClose={() => {
          setEditingAsset(null);
          setCreateWithCode(null);
        }}
        editingAsset={editingAsset}
        initialCode={createWithCode ?? undefined}
      />

      <PmChecklistModal asset={pmAsset} onClose={() => setPmAsset(null)} />

      <DamageReportModal asset={damageAsset} onClose={() => setDamageAsset(null)} />

      <QrLabelModal
        open={Boolean(labelAsset)}
        onClose={() => setLabelAsset(null)}
        assets={labelAsset ? [labelAsset] : []}
      />
    </div>
  );
};
