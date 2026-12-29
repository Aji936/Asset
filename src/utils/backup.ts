import type { AppDatabase } from '../types';

export interface BackupEnvelope {
  appName: string;
  version: string;
  exportedAt: string;
  data: AppDatabase;
}

function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDatabaseAsJson(db: AppDatabase): void {
  const payload: BackupEnvelope = {
    appName: 'AssetFlow - Aset Inventaris Kantor',
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    data: db,
  };
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  downloadTextFile(
    JSON.stringify(payload, null, 2),
    `AssetFlow_Backup_${stamp}.json`,
    'application/json;charset=utf-8',
  );
}

function sqlVal(val: unknown): string {
  if (val === null || val === undefined || val === '') return 'NULL';
  const str = String(val).replace(/'/g, "''");
  return `'${str}'`;
}

export function exportDatabaseAsSql(db: AppDatabase): void {
  const lines: string[] = [
    '-- ============================================================',
    '-- AssetFlow — Database Backup (SQL Dump)',
    `-- Generated at: ${new Date().toISOString()}`,
    '-- Compatible with PostgreSQL / SQLite / MySQL (adjust types as needed)',
    '-- ============================================================',
    '',
    '-- Departemen',
    'CREATE TABLE IF NOT EXISTS departments (id VARCHAR(64) PRIMARY KEY, kode VARCHAR(50), nama VARCHAR(150), deskripsi TEXT, created_at VARCHAR(40));',
  ];

  for (const d of db.departments) {
    lines.push(
      `INSERT INTO departments (id, kode, nama, deskripsi, created_at) VALUES (${sqlVal(d.id)}, ${sqlVal(d.kode)}, ${sqlVal(d.nama)}, ${sqlVal(d.deskripsi)}, ${sqlVal(d.createdAt)});`,
    );
  }

  lines.push(
    '',
    '-- Kategori Aset',
    'CREATE TABLE IF NOT EXISTS categories (id VARCHAR(64) PRIMARY KEY, nama VARCHAR(120), prefix VARCHAR(20), deskripsi TEXT, created_at VARCHAR(40));',
  );
  for (const c of db.categories) {
    lines.push(
      `INSERT INTO categories (id, nama, prefix, deskripsi, created_at) VALUES (${sqlVal(c.id)}, ${sqlVal(c.nama)}, ${sqlVal(c.prefix)}, ${sqlVal(c.deskripsi)}, ${sqlVal(c.createdAt)});`,
    );
  }

  lines.push(
    '',
    '-- Users',
    'CREATE TABLE IF NOT EXISTS users (id VARCHAR(64) PRIMARY KEY, username VARCHAR(80), email VARCHAR(150), password VARCHAR(255), nama_lengkap VARCHAR(150), role VARCHAR(20), departemen_id VARCHAR(64), created_at VARCHAR(40));',
  );
  for (const u of db.users) {
    lines.push(
      `INSERT INTO users (id, username, email, password, nama_lengkap, role, departemen_id, created_at) VALUES (${sqlVal(u.id)}, ${sqlVal(u.username)}, ${sqlVal(u.email)}, ${sqlVal(u.password)}, ${sqlVal(u.namaLengkap)}, ${sqlVal(u.role)}, ${sqlVal(u.departemenId)}, ${sqlVal(u.createdAt)});`,
    );
  }

  lines.push(
    '',
    '-- Assets',
    'CREATE TABLE IF NOT EXISTS assets (id VARCHAR(64) PRIMARY KEY, code_list VARCHAR(40) UNIQUE, nama_barang VARCHAR(200), kategori_id VARCHAR(64), brand VARCHAR(100), type_spec TEXT, serial_number VARCHAR(120), location VARCHAR(180), tanggal_beli VARCHAR(20), harga_pembelian NUMERIC(18,2), kondisi VARCHAR(30), status VARCHAR(30), departemen_id VARCHAR(64), pic_pengguna VARCHAR(120), keterangan TEXT, last_pm_date VARCHAR(20), next_pm_date VARCHAR(20), created_at VARCHAR(40), updated_at VARCHAR(40));',
  );
  for (const a of db.assets) {
    lines.push(
      `INSERT INTO assets (id, code_list, nama_barang, kategori_id, brand, type_spec, serial_number, location, tanggal_beli, harga_pembelian, kondisi, status, departemen_id, pic_pengguna, keterangan, last_pm_date, next_pm_date, created_at, updated_at) VALUES (${sqlVal(a.id)}, ${sqlVal(a.kodeAset)}, ${sqlVal(a.namaBarang)}, ${sqlVal(a.kategoriId)}, ${sqlVal(a.brand)}, ${sqlVal(a.typeSpec)}, ${sqlVal(a.serialNumber)}, ${sqlVal(a.location)}, ${sqlVal(a.tanggalBeli)}, ${Number(a.hargaPembelian ?? 0)}, ${sqlVal(a.kondisi)}, ${sqlVal(a.status)}, ${sqlVal(a.departemenId)}, ${sqlVal(a.picPengguna)}, ${sqlVal(a.keterangan)}, ${sqlVal(a.lastPmDate)}, ${sqlVal(a.nextPmDate)}, ${sqlVal(a.createdAt)}, ${sqlVal(a.updatedAt)});`,
    );
  }

  lines.push(
    '',
    '-- Preventive Maintenance Records',
    'CREATE TABLE IF NOT EXISTS pm_records (id VARCHAR(64) PRIMARY KEY, asset_id VARCHAR(64), kode_aset VARCHAR(40), nama_barang VARCHAR(200), tanggal_pm VARCHAR(20), next_pm_date VARCHAR(20), items_json TEXT, catatan_temuan TEXT, status_akhir VARCHAR(50), teknisi_nama VARCHAR(120), mengetahui_nama VARCHAR(120), created_by_user_id VARCHAR(64), created_at VARCHAR(40));',
  );
  for (const p of db.pmRecords) {
    lines.push(
      `INSERT INTO pm_records (id, asset_id, kode_aset, nama_barang, tanggal_pm, next_pm_date, items_json, catatan_temuan, status_akhir, teknisi_nama, mengetahui_nama, created_by_user_id, created_at) VALUES (${sqlVal(p.id)}, ${sqlVal(p.assetId)}, ${sqlVal(p.kodeAset)}, ${sqlVal(p.namaBarang)}, ${sqlVal(p.tanggalPm)}, ${sqlVal(p.nextPmDate)}, ${sqlVal(JSON.stringify(p.items))}, ${sqlVal(p.catatanTemuan)}, ${sqlVal(p.statusAkhir)}, ${sqlVal(p.teknisiNama)}, ${sqlVal(p.mengetahuiNama)}, ${sqlVal(p.createdByUserId)}, ${sqlVal(p.createdAt)});`,
    );
  }

  lines.push(
    '',
    '-- Asset Logs (Riwayat Mutasi)',
    'CREATE TABLE IF NOT EXISTS asset_logs (id VARCHAR(64) PRIMARY KEY, asset_id VARCHAR(64), kode_aset VARCHAR(40), nama_barang VARCHAR(200), action VARCHAR(60), deskripsi TEXT, user_id VARCHAR(64), user_name VARCHAR(120), user_role VARCHAR(20), timestamp VARCHAR(40));',
  );
  for (const l of db.logs) {
    lines.push(
      `INSERT INTO asset_logs (id, asset_id, kode_aset, nama_barang, action, deskripsi, user_id, user_name, user_role, timestamp) VALUES (${sqlVal(l.id)}, ${sqlVal(l.assetId)}, ${sqlVal(l.kodeAset)}, ${sqlVal(l.namaBarang)}, ${sqlVal(l.action)}, ${sqlVal(l.deskripsi)}, ${sqlVal(l.userId)}, ${sqlVal(l.userName)}, ${sqlVal(l.userRole)}, ${sqlVal(l.timestamp)});`,
    );
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  downloadTextFile(
    lines.join('\n'),
    `AssetFlow_Backup_${stamp}.sql`,
    'application/sql;charset=utf-8',
  );
}

export async function parseBackupJsonFile(
  file: File,
): Promise<{ ok: true; data: AppDatabase; exportedAt?: string } | { ok: false; error: string }> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as Partial<BackupEnvelope & AppDatabase>;
    const candidate = (parsed.data ?? parsed) as Partial<AppDatabase>;

    if (
      !Array.isArray(candidate.assets) ||
      !Array.isArray(candidate.categories) ||
      !Array.isArray(candidate.departments) ||
      !Array.isArray(candidate.users)
    ) {
      return {
        ok: false,
        error: 'Struktur file backup JSON tidak valid. Pastikan file berasal dari fitur Backup AssetFlow.',
      };
    }

    const normalized: AppDatabase = {
      users: candidate.users,
      categories: candidate.categories,
      departments: candidate.departments,
      assets: candidate.assets,
      logs: Array.isArray(candidate.logs) ? candidate.logs : [],
      pmRecords: Array.isArray(candidate.pmRecords) ? candidate.pmRecords : [],
    };

    return { ok: true, data: normalized, exportedAt: parsed.exportedAt };
  } catch {
    return {
      ok: false,
      error: 'Gagal membaca file JSON. Pastikan file tidak rusak dan berformat .json.',
    };
  }
}
