export type UserRole = 'admin' | 'operator' | 'viewer';

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  namaLengkap: string;
  role: UserRole;
  departemenId: string;
  createdAt: string;
}

export interface Category {
  id: string;
  nama: string;
  prefix: string; // contoh: "IT-", "FRN-", "KND-", "ALT-"
  deskripsi: string;
  createdAt: string;
}

export interface Department {
  id: string;
  kode: string; // contoh: "ENG", "GA/IT"
  nama: string;
  deskripsi: string;
  createdAt: string;
}

export type AssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';

export type AssetStatus = 'Tersedia' | 'Digunakan' | 'Maintenance' | 'Disposed';

export interface Asset {
  id: string;
  kodeAset: string; // Code List: e.g. 11-001 (auto-generated, editable by Admin)
  namaBarang: string;
  kategoriId: string;
  brand: string; // Merek barang
  typeSpec: string; // Type / Specification teknis
  merekModel: string; // backward compatibility display (brand + typeSpec)
  serialNumber: string;
  location: string; // Lokasi penempatan / gedung / departemen
  tanggalBeli: string; // YYYY-MM-DD
  hargaPembelian: number; // Nominal Rupiah
  kondisi: AssetCondition;
  status: AssetStatus;
  departemenId: string;
  picPengguna: string;
  keterangan: string;
  lastPmDate?: string; // YYYY-MM-DD
  nextPmDate?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export type AssetLogAction =
  | 'Tambah Aset'
  | 'Perubahan Status'
  | 'Mutasi Departemen/PIC'
  | 'Perubahan Kondisi'
  | 'Perbaikan'
  | 'Preventive Maintenance'
  | 'Lapor Kerusakan'
  | 'Import Excel'
  | 'Update Data'
  | 'Hapus Aset';

export interface AssetLog {
  id: string;
  assetId: string;
  kodeAset: string;
  namaBarang: string;
  action: AssetLogAction;
  deskripsi: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  timestamp: string; // ISO string
}

export type PmSection = 'Hardware' | 'Software' | 'Pelabelan';

export type PmCheckResult = 'OK' | 'Perlu Tindakan' | 'N/A';

export type PmScheduleStatus = 'Terjadwal' | 'Jatuh Tempo' | 'Selesai' | 'Terlambat';

export type PmFinalStatus =
  | 'Normal / Siap Pakai'
  | 'Perlu Tindak Lanjut'
  | 'Perlu Perbaikan';

export interface PmChecklistItem {
  id: string;
  section: PmSection;
  label: string;
  result: PmCheckResult;
  note: string;
}

export interface PmRecord {
  id: string;
  assetId: string;
  kodeAset: string;
  namaBarang: string;
  tanggalPm: string; // YYYY-MM-DD
  nextPmDate: string; // YYYY-MM-DD
  items: PmChecklistItem[];
  catatanTemuan: string;
  statusAkhir: PmFinalStatus;
  teknisiNama: string;
  teknisiSignature: string; // data URL (image or canvas)
  teknisiStempel: string; // data URL (optional stamp image)
  mengetahuiNama: string;
  mengetahuiSignature: string; // data URL (image or canvas)
  mengetahuiStempel: string; // data URL (optional stamp image)
  createdByUserId: string;
  createdAt: string;
}

export type PageRoute =
  | 'dashboard'
  | 'new-asset'
  | 'maintenance'
  | 'scan'
  | 'logs'
  | 'categories'
  | 'departments'
  | 'users'
  | 'backup';

export interface AppDatabase {
  users: User[];
  categories: Category[];
  departments: Department[];
  assets: Asset[];
  logs: AssetLog[];
  pmRecords: PmRecord[];
}
