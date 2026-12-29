import React from 'react';
import { Package, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../context/AppContext';
import type { Asset } from '../types';
import { Modal } from './ui/Modal';

interface QrLabelModalProps {
  open: boolean;
  onClose: () => void;
  assets: Asset[];
}

export const QrLabelModal: React.FC<QrLabelModalProps> = ({ open, onClose, assets }) => {
  const { getDepartmentById, getCategoryById } = useApp();

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cetak Label QR Code Aset"
      subtitle={`${assets.length} label aset siap dicetak dalam format kartu ringkas (A4).`}
      size="xl"
      printContainer
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 no-print">
          <div className="text-xs sm:text-sm text-slate-600">
            Pastikan opsi <strong>Background graphics</strong> aktif di dialog cetak browser untuk hasil terbaik.
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-sm font-semibold shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Printer className="h-4 w-4" />
            Cetak Label ({assets.length})
          </button>
        </div>

        <div
          className={
            assets.length === 1
              ? 'flex justify-center py-4 print-label-grid'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print-label-grid'
          }
        >
          {assets.map((asset) => {
            const dept = getDepartmentById(asset.departemenId);
            const cat = getCategoryById(asset.kategoriId);
            const shortBrandType = `${asset.brand && asset.brand !== '-' ? asset.brand : ''} ${
              asset.typeSpec && asset.typeSpec !== '-' ? asset.typeSpec : ''
            }`.trim();

            return (
              <div
                key={asset.id}
                className="print-label-card w-full max-w-[300px] border-2 border-slate-900 rounded-xl bg-white overflow-hidden flex flex-col"
              >
                {/* Header strip */}
                <div className="bg-slate-900 text-white px-3 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-blue-400" />
                    <span className="text-[11px] font-bold tracking-wide uppercase">
                      ASSETFLOW
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold bg-white/15 px-1.5 py-0.5 rounded">
                    CAT {cat ? cat.prefix.replace(/-$/, '') : '-'}
                  </span>
                </div>

                {/* Body */}
                <div className="p-3 flex items-center gap-3">
                  <div className="p-1.5 border border-slate-200 rounded-lg bg-white shrink-0">
                    <QRCodeSVG value={asset.kodeAset} size={84} level="M" includeMargin={false} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-mono text-sm font-bold text-slate-900 tracking-tight leading-none">
                      {asset.kodeAset}
                    </div>
                    <div className="text-[10px] font-semibold text-blue-700 truncate">
                      {cat?.nama ?? '-'}
                    </div>
                    <div className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug">
                      {shortBrandType || asset.namaBarang}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">
                      SN: {asset.serialNumber || '-'}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-[10px] text-slate-500">
                  <span className="truncate">{asset.location || dept?.kode || '-'}</span>
                  <span className="font-semibold text-slate-700 shrink-0">{dept?.kode ?? '-'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
