import * as XLSX from 'xlsx';
import type { BulkAssetImportRow } from '../context/AppContext';
import type { Asset, Category, Department } from '../types';

export function downloadAssetImportTemplate(): void {
  const sampleRows = [
    {
      'Code List': '11-006',
      Category: '11',
      'Nama Barang': 'Laptop HP ProBook 440 G10',
      Brand: 'HP',
      'Type / Specification': 'ProBook 440 G10 / Core i5 / 16GB / 512GB SSD',
      'Serial Number': 'HP-440-10099',
      Location: 'Gedung Kantor Lt. 1 — GA/IT',
      Departemen: 'GA/IT',
      'Tanggal Pembelian': '2026-12-01',
      'Harga Pembelian': 13500000,
      Kondisi: 'Baik',
      Status: 'Tersedia',
      'PIC/Pengguna': 'Tim GA/IT',
      Keterangan: 'Contoh baris — hapus atau ganti sebelum import',
      'Jadwal PM Berikutnya': '2027-06-01',
    },
    {
      'Code List': '',
      Category: '55',
      'Nama Barang': 'Forklift Electric 2.5 Ton',
      Brand: 'Toyota',
      'Type / Specification': '8FBE25 / 2.5 Ton / Battery 48V',
      'Serial Number': 'TY-FL-8891',
      Location: 'Gudang Bahan Baku',
      Departemen: 'GA/IT',
      'Tanggal Pembelian': '2026-10-15',
      'Harga Pembelian': 320000000,
      Kondisi: 'Baik',
      Status: 'Digunakan',
      'PIC/Pengguna': 'Operator Gudang',
      Keterangan: 'Code List kosong akan digenerate otomatis (55-002)',
      'Jadwal PM Berikutnya': '',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 28 },
    { wch: 14 },
    { wch: 36 },
    { wch: 18 },
    { wch: 28 },
    { wch: 14 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
    { wch: 13 },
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

function parsePriceCell(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, val);
  const cleaned = String(val ?? '').replace(/[^0-9]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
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
    codeList: String(pick(row, ['Code List', 'Kode Aset', 'code_list', 'kodeAset']) ?? ''),
    kategori: String(pick(row, ['Category', 'Kategori', 'Kategori Aset', 'kategori']) ?? ''),
    namaBarang: String(pick(row, ['Nama Barang', 'nama_barang', 'namaBarang', 'Nama']) ?? ''),
    brand: String(pick(row, ['Brand', 'Merek', 'brand']) ?? ''),
    typeSpec: String(
      pick(row, ['Type / Specification', 'Type/Specification', 'Type', 'Specification', 'Merek/Model', 'type_spec']) ?? '',
    ),
    serialNumber: String(pick(row, ['Serial Number', 'SN', 'serial_number']) ?? ''),
    location: String(pick(row, ['Location', 'Lokasi', 'location']) ?? ''),
    departemen: String(pick(row, ['Departemen', 'Dept', 'departemen']) ?? ''),
    tanggalBeli: normalizeDateCell(pick(row, ['Tanggal Pembelian', 'Tanggal Beli', 'tanggal_beli'])),
    hargaPembelian: parsePriceCell(pick(row, ['Harga Pembelian', 'Harga', 'harga_pembelian'])),
    kondisi: String(pick(row, ['Kondisi', 'kondisi']) ?? ''),
    status: String(pick(row, ['Status', 'status']) ?? ''),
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
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const deptMap = new Map(departments.map((d) => [d.id, d.kode]));

  const rows = assets.map((a, idx) => {
    const cat = catMap.get(a.kategoriId);
    return {
      No: idx + 1,
      'Code List': a.kodeAset,
      Category: cat ? `${cat.prefix.replace(/-$/, '')} - ${cat.nama}` : '-',
      'Nama Barang': a.namaBarang,
      Brand: a.brand || '-',
      'Type / Specification': a.typeSpec || a.merekModel || '-',
      'Serial Number': a.serialNumber || '-',
      Location: a.location || '-',
      Departemen: deptMap.get(a.departemenId) ?? '-',
      'Tanggal Pembelian': a.tanggalBeli || '-',
      'Harga Pembelian (Rp)': a.hargaPembelian ?? 0,
      Kondisi: a.kondisi,
      Status: a.status,
      'PIC/Pengguna': a.picPengguna || '-',
      'PM Terakhir': a.lastPmDate || '-',
      'Jadwal PM Berikutnya': a.nextPmDate || '-',
      Keterangan: a.keterangan || '-',
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 11 },
    { wch: 30 },
    { wch: 26 },
    { wch: 14 },
    { wch: 34 },
    { wch: 18 },
    { wch: 26 },
    { wch: 13 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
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
