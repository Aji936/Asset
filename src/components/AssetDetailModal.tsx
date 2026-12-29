import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  ClipboardCheck,
  Edit3,
  History,
  MapPin,
  Printer,
  User as UserIcon,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../context/AppContext';
import type { Asset } from '../types';
import { formatDateID, formatDateTimeID, formatRupiah } from '../utils/format';
import { ConditionBadge, LogActionBadge, StatusBadge } from './ui/Badges';
import { Modal } from './ui/Modal';

interface AssetDetailModalProps {
  asset: Asset | null;
  onClose: () => void;
  onEdit?: (asset: Asset) => void;
  onPrintLabel?: (asset: Asset) => void;
  onStartPm?: (asset: Asset) => void;
  onReportDamage?: (asset: Asset) => void;
}

export const AssetDetailModal: React.FC<AssetDetailModalProps> = ({
  asset,
  onClose,
  onEdit,
  onPrintLabel,
  onStartPm,
  onReportDamage,
}) => {
  const { db, canInputEdit, getCategoryById, getDepartmentById } = useApp();

  const assetLogs = useMemo(() => {
    if (!asset) return [];
    return db.logs.filter((l) => l.assetId === asset.id || l.kodeAset === asset.kodeAset);
  }, [asset, db.logs]);

  if (!asset) return null;

  const category = getCategoryById(asset.kategoriId);
  const dept = getDepartmentById(asset.departemenId);

  return (
    <Modal
      open={Boolean(asset)}
      onClose={onClose}
      title={asset.namaBarang}
      subtitle={`Code List: ${asset.kodeAset}`}
      size="lg"
    >
      <div className="space-y-6">
        {/* Top summary with QR */}
        <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs shrink-0 flex flex-col items-center gap-1.5">
            <QRCodeSVG value={asset.kodeAset} size={112} level="M" />
            <span className="font-mono text-xs font-bold text-slate-900">{asset.kodeAset}</span>
          </div>

          <div className="flex-1 w-full space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={asset.status} />
              <ConditionBadge condition={asset.kondisi} />
              <span className="inline-flex items-center rounded-full bg-indigo-50 ring-1 ring-inset ring-indigo-600/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {category ? `${category.prefix.replace(/-$/, '')} — ${category.nama}` : '-'}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Brand (Merek)</dt>
                <dd className="font-semibold text-slate-900">{asset.brand || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Serial Number</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {asset.serialNumber || '-'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Type / Specification</dt>
                <dd className="font-medium text-slate-900">{asset.typeSpec || asset.merekModel || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Location</dt>
                <dd className="font-medium text-slate-900 flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{asset.location || dept?.kode || '-'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Departemen / PIC</dt>
                <dd className="font-medium text-slate-900 flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    {dept?.kode ?? '-'} • {asset.picPengguna || '-'}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Tanggal Pembelian</dt>
                <dd className="font-medium text-slate-900 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  {formatDateID(asset.tanggalBeli)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Harga Pembelian</dt>
                <dd className="font-bold text-emerald-700 flex items-center gap-1.5">
                  <Banknote className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  {formatRupiah(asset.hargaPembelian)}
                </dd>
              </div>
            </dl>

            {asset.keterangan && (
              <div className="pt-2 border-t border-slate-200/80">
                <div className="text-xs text-slate-500 mb-0.5">Keterangan</div>
                <p className="text-sm text-slate-700 leading-relaxed">{asset.keterangan}</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {onReportDamage && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onReportDamage(asset);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-sm font-medium text-rose-700 cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4" />
              Lapor Kerusakan
            </button>
          )}
          {canInputEdit && onStartPm && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartPm(asset);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 px-3.5 py-2 text-sm font-semibold text-cyan-800 cursor-pointer"
            >
              <ClipboardCheck className="h-4 w-4" />
              Checklist PM
            </button>
          )}
          {canInputEdit && onPrintLabel && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPrintLabel(asset);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak Label QR
            </button>
          )}
          {canInputEdit && onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(asset);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              Edit Data
            </button>
          )}
        </div>

        {/* Per-asset History */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <History className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">
              Riwayat Aset ({assetLogs.length})
            </h3>
          </div>

          {assetLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-500">
              Belum ada catatan riwayat untuk aset ini.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
              {assetLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200 bg-white p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <LogActionBadge action={log.action} />
                    <span className="text-xs text-slate-400">
                      {formatDateTimeID(log.timestamp)}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-snug">{log.deskripsi}</p>
                  <div className="mt-1.5 text-xs text-slate-500">
                    Oleh: <span className="font-medium text-slate-700">{log.userName}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
