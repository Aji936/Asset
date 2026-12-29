import type { Asset, Category, PmChecklistItem, PmScheduleStatus } from '../types';

export const DEFAULT_PM_CHECKLIST_TEMPLATE: Omit<PmChecklistItem, 'result' | 'note'>[] = [
  // Hardware
  { id: 'hw-dust', section: 'Hardware', label: 'Pembersihan debu casing/fan' },
  { id: 'hw-thermal', section: 'Hardware', label: 'Pengecekan pasta termal' },
  { id: 'hw-cable', section: 'Hardware', label: 'Kondisi kabel/adaptor' },
  { id: 'hw-peripheral', section: 'Hardware', label: 'Layar/keyboard/mouse' },
  { id: 'hw-battery', section: 'Hardware', label: 'Kondisi baterai/PSU' },
  // Software
  { id: 'sw-os', section: 'Software', label: 'Update OS/Antivirus' },
  { id: 'sw-storage', section: 'Software', label: 'Pengecekan kapasitas storage' },
  { id: 'sw-backup', section: 'Software', label: 'Backup data penting' },
  { id: 'sw-perf', section: 'Software', label: 'Uji performa/booting' },
  // Pelabelan
  { id: 'lbl-qr', section: 'Pelabelan', label: 'Kejelasan label Kode Aset & QR Code' },
];

export function createInitialPmChecklist(): PmChecklistItem[] {
  return DEFAULT_PM_CHECKLIST_TEMPLATE.map((item) => ({
    ...item,
    result: 'OK',
    note: '',
  }));
}

export function addMonthsDateStr(baseDate: string, months = 6): string {
  const parsed = baseDate ? new Date(`${baseDate}T00:00:00`) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    now.setMonth(now.getMonth() + months);
    return now.toISOString().slice(0, 10);
  }
  const day = parsed.getDate();
  parsed.setMonth(parsed.getMonth() + months);
  if (parsed.getDate() < day) {
    parsed.setDate(0);
  }
  return parsed.toISOString().slice(0, 10);
}

export function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 999;
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function isItCategory(category: Category | undefined): boolean {
  if (!category) return false;
  const name = category.nama.toLowerCase();
  const prefix = category.prefix.toLowerCase();
  return (
    prefix.startsWith('11') ||
    prefix.startsWith('it') ||
    name.includes('office equipment') ||
    name.includes('it') ||
    name.includes('komputer') ||
    name.includes('laptop') ||
    name.includes('pc')
  );
}

export function computePmStatus(
  asset: Asset,
  recentDoneDays = 30,
): { status: PmScheduleStatus; nextDate: string; daysRemaining: number } {
  const fallbackNext = asset.tanggalBeli
    ? addMonthsDateStr(asset.tanggalBeli, 6)
    : addMonthsDateStr(new Date().toISOString().slice(0, 10), 6);
  const nextDate = asset.nextPmDate || fallbackNext;
  const daysRemaining = getDaysUntil(nextDate);

  // If PM was just completed within the last `recentDoneDays` and next date is far ahead
  if (asset.lastPmDate) {
    const daysSinceLast = -getDaysUntil(asset.lastPmDate);
    if (daysSinceLast >= 0 && daysSinceLast <= recentDoneDays && daysRemaining > 14) {
      return { status: 'Selesai', nextDate, daysRemaining };
    }
  }

  if (daysRemaining < 0) {
    return { status: 'Terlambat', nextDate, daysRemaining };
  }
  if (daysRemaining <= 14) {
    return { status: 'Jatuh Tempo', nextDate, daysRemaining };
  }
  return { status: 'Terjadwal', nextDate, daysRemaining };
}
