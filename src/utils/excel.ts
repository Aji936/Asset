import * as XLSX from 'xlsx';
import type { BulkAssetImportRow } from '../context/AppContext';
import type { Asset, Category, Department } from '../types';

export function downloadAssetImportTemplate(): void {
  const sampleRows = [
    {
      'Nama Barang': 'Laptop HP ProBook 440 G10',
      Kategori: 'IT/Komputer',
      'Merek/Model': 'HP ProBook 440 i5/16GB',
      'Serial Number': 'HP-440-10099',
      'Tanggal Beli': '2026-12-01',
      Kondisi: 'Baik',
      Status: 'Tersedia',
      Departemen: 'GA/IT',
      'PIC/Pengguna': 'Tim GA/IT',
      Keterangan: 'Contoh baris — hapus atau ganti sebelum import',
      'Jadwal PM Berikutnya': '2027-06-01',
    },
    {
      'Nama Barang': 'Kursi Staff Ergonomis',
      Kategori: 'Furnitur',
      'Merek/Model': 'Chitose Staff Mesh',
      'Serial Number': 'CH-STF-0221',
      'Tanggal Beli': '2026-11-15',
      Kondisi: 'Baik',
      Status: 'Digunakan',
      Departemen: 'HRD',
      'PIC/Pengguna': 'Siti Nurhaliza',
      Keterangan: 'Ruang HRD Lt. 2',
      'Jadwal PM Berikutnya': '',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = [
    { wch: 28 },
    { wch: 16 },
    { wch: 24 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 34 },
    { wch: 20 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template Aset');
  XLSX.writeFile(wb, 'Template_Import_Aset_AssetFlow.xlsx');
}

function normalizeDateCell(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'number') {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${m}-${d}`;
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const slashMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const [, d, m, y] = slashMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return str;
}

export async function parseAssetImportFile(file: File): Promise<BulkAssetImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const pick = (row: Record<string, unknown>, keys: string[]): unknown => {
    for (const key of keys) {
      if (row[key] !== undefined && row[key] !== '') return row[key];
      const match = Object.keys(row).find(
        (k) => k.trim().toLowerCase() === key.trim().toLowerCase(),
      );
      if (match && row[match] !== undefined && row[match] !== '') return row[match];
    }
    return '';
  };

  return rawRows.map((row) => ({
    namaBarang: String(pick(row, ['Nama Barang', 'nama_barang', 'namaBarang', 'Nama']) ?? ''),
    kategori: String(pick(row, ['Kategori', 'Kategori Aset', 'kategori']) ?? ''),
    merekModel: String(pick(row, ['Merek/Model', 'Merek', 'Model', 'merek_model']) ?? ''),
    serialNumber: String(pick(row, ['Serial Number', 'SN', 'serial_number']) ?? ''),
    tanggalBeli: normalizeDateCell(pick(row, ['Tanggal Beli', 'tanggal_beli'])),
    kondisi: String(pick(row, ['Kondisi', 'kondisi']) ?? ''),
    status: String(pick(row, ['Status', 'status']) ?? ''),
    departemen: String(pick(row, ['Departemen', 'Dept', 'departemen']) ?? ''),
    picPengguna: String(pick(row, ['PIC/Pengguna', 'PIC', 'Pengguna', 'pic']) ?? ''),
    keterangan: String(pick(row, ['Keterangan', 'Catatan', 'keterangan']) ?? ''),
    nextPmDate: normalizeDateCell(pick(row, ['Jadwal PM Berikutnya', 'next_pm_date', 'Next PM'])),
  }));
}

export function exportAssetsToExcel(
  assets: Asset[],
  categories: Category[],
  departments: Department[],
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.nama]));
  const deptMap = new Map(departments.map((d) => [d.id, d.kode]));

  const rows = assets.map((a, idx) => ({
    No: idx + 1,
    'Kode Aset': a.kodeAset,
    'Nama Barang': a.namaBarang,
    Kategori: catMap.get(a.kategoriId) ?? '-',
    'Merek/Model': a.merekModel || '-',
    'Serial Number': a.serialNumber || '-',
    'Tanggal Beli': a.tanggalBeli || '-',
    Kondisi: a.kondisi,
    Status: a.status,
    Departemen: deptMap.get(a.departemenId) ?? '-',
    'PIC/Pengguna': a.picPengguna || '-',
    'PM Terakhir': a.lastPmDate || '-',
    'Jadwal PM Berikutnya': a.nextPmDate || '-',
    Keterangan: a.keterangan || '-',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 28 },
    { wch: 16 },
    { wch: 24 },
    { wch: 18 },
    { wch: 13 },
    { wch: 14 },
    { wch: 13 },
    { wch: 13 },
    { wch: 20 },
    { wch: 13 },
    { wch: 18 },
    { wch: 30 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Daftar Aset');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Laporan_Inventaris_Aset_${stamp}.xlsx`);
}
