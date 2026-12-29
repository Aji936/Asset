import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, FileDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Asset, PmChecklistItem, PmCheckResult, PmFinalStatus, PmSection } from '../types';
import { exportPmChecklistToPdf } from '../utils/pdf';
import { addMonthsDateStr, createInitialPmChecklist } from '../utils/pm';
import { SignaturePad } from './SignaturePad';
import { Modal } from './ui/Modal';

interface PmChecklistModalProps {
  asset: Asset | null;
  onClose: () => void;
}

const SECTIONS: PmSection[] = ['Hardware', 'Software', 'Pelabelan'];
const RESULT_OPTIONS: PmCheckResult[] = ['OK', 'Perlu Tindakan', 'N/A'];
const FINAL_STATUS_OPTIONS: PmFinalStatus[] = [
  'Normal / Siap Pakai',
  'Perlu Tindak Lanjut',
  'Perlu Perbaikan',
];

export const PmChecklistModal: React.FC<PmChecklistModalProps> = ({ asset, onClose }) => {
  const { currentUser, addPmRecord, getCategoryById, getDepartmentById } = useApp();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [tanggalPm, setTanggalPm] = useState(todayStr);
  const [nextPmDate, setNextPmDate] = useState(addMonthsDateStr(todayStr, 6));
  const [items, setItems] = useState<PmChecklistItem[]>(createInitialPmChecklist);
  const [catatanTemuan, setCatatanTemuan] = useState('');
  const [statusAkhir, setStatusAkhir] = useState<PmFinalStatus>('Normal / Siap Pakai');

  const [teknisiNama, setTeknisiNama] = useState('');
  const [teknisiSignature, setTeknisiSignature] = useState('');
  const [teknisiStempel, setTeknisiStempel] = useState('');

  const [mengetahuiNama, setMengetahuiNama] = useState('');
  const [mengetahuiSignature, setMengetahuiSignature] = useState('');
  const [mengetahuiStempel, setMengetahuiStempel] = useState('');

  const [error, setError] = useState('');

  useEffect(() => {
    if (!asset) return;
    const now = new Date().toISOString().slice(0, 10);
    setTanggalPm(now);
    setNextPmDate(addMonthsDateStr(now, 6));
    setItems(createInitialPmChecklist());
    setCatatanTemuan('');
    setStatusAkhir('Normal / Siap Pakai');
    setTeknisiNama(currentUser?.namaLengkap ?? '');
    setTeknisiSignature('');
    setTeknisiStempel('');
    setMengetahuiNama(asset.picPengguna && asset.picPengguna !== '-' ? asset.picPengguna : 'Atasan / PIC Dept.');
    setMengetahuiSignature('');
    setMengetahuiStempel('');
    setError('');
  }, [asset, currentUser?.namaLengkap]);

  if (!asset) return null;

  const updateItem = (id: string, patch: Partial<PmChecklistItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleTanggalPmChange = (val: string) => {
    setTanggalPm(val);
    setNextPmDate(addMonthsDateStr(val, 6));
  };

  const handleSave = (alsoExportPdf: boolean) => {
    setError('');
    const res = addPmRecord({
      assetId: asset.id,
      tanggalPm,
      nextPmDate,
      items,
      catatanTemuan,
      statusAkhir,
      teknisiNama,
      teknisiSignature,
      teknisiStempel,
      mengetahuiNama,
      mengetahuiSignature,
      mengetahuiStempel,
    });
    if (!res.ok || !res.record) {
      setError(res.error ?? 'Gagal menyimpan checklist PM.');
      return;
    }
    if (alsoExportPdf) {
      exportPmChecklistToPdf(
        res.record,
        asset,
        getCategoryById(asset.kategoriId),
        getDepartmentById(asset.departemenId),
      );
    }
    onClose();
  };

  const issueCount = items.filter((i) => i.result === 'Perlu Tindakan').length;

  return (
    <Modal
      open={Boolean(asset)}
      onClose={onClose}
      title={`Checklist Preventive Maintenance — ${asset.kodeAset}`}
      subtitle={`${asset.namaBarang} • ${asset.merekModel} • SN: ${asset.serialNumber}`}
      size="xl"
    >
      <div className="space-y-5">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Schedule Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-blue-50/60 border border-blue-100 p-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              Tanggal Pelaksanaan PM
            </label>
            <input
              type="date"
              value={tanggalPm}
              onChange={(e) => handleTanggalPmChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jadwal PM Berikutnya (otomatis +6 bulan)
            </label>
            <input
              type="date"
              value={nextPmDate}
              onChange={(e) => setNextPmDate(e.target.value)}
              className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-sm font-semibold text-blue-800 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Checklist Sections */}
        <div className="space-y-4">
          {SECTIONS.map((section) => {
            const sectionItems = items.filter((i) => i.section === section);
            return (
              <div
                key={section}
                className="rounded-2xl border border-slate-200 overflow-hidden bg-white"
              >
                <div className="bg-slate-900 text-white px-4 py-2 text-xs font-bold uppercase tracking-wider">
                  {section}
                </div>
                <div className="divide-y divide-slate-100">
                  {sectionItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 sm:px-4 flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4"
                    >
                      <div className="text-sm font-medium text-slate-800 lg:w-64 shrink-0">
                        {item.label}
                      </div>
                      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 gap-0.5 shrink-0">
                        {RESULT_OPTIONS.map((opt) => {
                          const active = item.result === opt;
                          const activeCls =
                            opt === 'OK'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : opt === 'Perlu Tindakan'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-slate-600 text-white shadow-xs';
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => updateItem(item.id, { result: opt })}
                              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                active ? activeCls : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        value={item.note}
                        onChange={(e) => updateItem(item.id, { note: e.target.value })}
                        placeholder="Catatan singkat (opsional)"
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary & Findings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Temuan
            </label>
            <textarea
              rows={3}
              value={catatanTemuan}
              onChange={(e) => setCatatanTemuan(e.target.value)}
              placeholder="Tuliskan hasil temuan, komponen yang diganti, atau rekomendasi tindak lanjut..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Status Akhir
            </label>
            <select
              value={statusAkhir}
              onChange={(e) => setStatusAkhir(e.target.value as PmFinalStatus)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 outline-none"
            >
              {FINAL_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-2">
              {issueCount > 0 ? (
                <span className="text-amber-700 font-semibold">
                  {issueCount} poin ditandai &quot;Perlu Tindakan&quot;.
                </span>
              ) : (
                <span className="text-emerald-700 font-medium">
                  Seluruh poin dalam kondisi baik / N/A.
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Digital Signatures & Stamps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SignaturePad
            title="PIC / Teknisi IT"
            nameValue={teknisiNama}
            onNameChange={setTeknisiNama}
            namePlaceholder="Nama Teknisi IT"
            signatureData={teknisiSignature}
            onSignatureChange={setTeknisiSignature}
            stampData={teknisiStempel}
            onStampChange={setTeknisiStempel}
          />
          <SignaturePad
            title="Mengetahui"
            nameValue={mengetahuiNama}
            onNameChange={setMengetahuiNama}
            namePlaceholder="Nama PIC / Atasan"
            signatureData={mengetahuiSignature}
            onSignatureChange={setMengetahuiSignature}
            stampData={mengetahuiStempel}
            onStampChange={setMengetahuiStempel}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            Simpan Checklist PM
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            Simpan &amp; Export PDF
          </button>
        </div>
      </div>
    </Modal>
  );
};
