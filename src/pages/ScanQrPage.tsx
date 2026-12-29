import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, QrCode, Search } from 'lucide-react';
import { AssetDetailModal } from '../components/AssetDetailModal';
import { DamageReportModal } from '../components/DamageReportModal';
import { PmChecklistModal } from '../components/PmChecklistModal';
import { QrLabelModal } from '../components/QrLabelModal';
import { useApp } from '../context/AppContext';
import type { Asset } from '../types';

export const ScanQrPage: React.FC = () => {
  const { db, isAdmin, notify } = useApp();
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [foundAsset, setFoundAsset] = useState<Asset | null>(null);
  const [labelAsset, setLabelAsset] = useState<Asset | null>(null);
  const [pmAsset, setPmAsset] = useState<Asset | null>(null);
  const [damageAsset, setDamageAsset] = useState<Asset | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerId = 'assetflow-qr-reader';

  const lookupCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return;
      const asset = db.assets.find((a) => a.kodeAset.toUpperCase() === code);
      if (asset) {
        setFoundAsset(asset);
        notify(`Aset ditemukan: ${asset.kodeAset} — ${asset.namaBarang}`, 'success');
      } else {
        notify(`Aset dengan kode "${code}" tidak ditemukan.`, 'error');
      }
    },
    [db.assets, notify],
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
      const instance = new Html5Qrcode(readerId);
      scannerRef.current = instance;
      setScanning(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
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
        'Kamera tidak dapat diakses. Pastikan izin kamera diberikan (HTTPS / localhost), atau gunakan pencarian Kode Aset manual di bawah.',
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
          Scan QR Code Aset
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Arahkan kamera ke label QR Code aset atau ketik kode aset secara manual untuk melihat detail dan riwayat.
        </p>
      </div>

      {/* Camera Scanner Card */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <QrCode className="h-4 w-4 text-blue-600" />
            Pemindai Kamera
          </div>
          {!scanning ? (
            <button
              type="button"
              onClick={startScanner}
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
              <QrCode className="h-12 w-12 text-slate-500 mb-3" />
              <p className="text-sm font-medium text-white">Kamera belum aktif</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Tekan "Aktifkan Kamera" untuk mulai memindai QR Code pada stiker aset.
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

      {/* Manual Lookup */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="text-sm font-semibold text-slate-800">Cari Kode Aset Manual</div>
        <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Contoh: IT-0001"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm font-mono uppercase text-slate-900 placeholder:normal-case placeholder:font-sans focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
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
        onPrintLabel={isAdmin ? (a) => setLabelAsset(a) : undefined}
        onStartPm={isAdmin ? (a) => setPmAsset(a) : undefined}
        onReportDamage={(a) => setDamageAsset(a)}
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
