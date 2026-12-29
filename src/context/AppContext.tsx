import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loadDatabase,
  loadSessionUserId,
  resetDatabase,
  saveDatabase,
  saveSessionUserId,
} from '../services/storage';
import type {
  AppDatabase,
  Asset,
  AssetLog,
  AssetLogAction,
  Category,
  Department,
  PmRecord,
  User,
} from '../types';
import { generateId, generateNextAssetCode, normalizePrefix } from '../utils/format';
import { addMonthsDateStr, isItCategory } from '../utils/pm';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface AssetInput {
  kodeAset?: string; // optional manual override (Code List)
  namaBarang: string;
  kategoriId: string;
  brand: string;
  typeSpec: string;
  merekModel?: string;
  serialNumber: string;
  location: string;
  tanggalBeli: string;
  hargaPembelian: number;
  kondisi: Asset['kondisi'];
  status: Asset['status'];
  departemenId: string;
  picPengguna: string;
  keterangan: string;
  catatanPerubahan?: string;
}

export interface PmRecordInput {
  assetId: string;
  tanggalPm: string;
  nextPmDate?: string;
  items: PmRecord['items'];
  catatanTemuan: string;
  statusAkhir: PmRecord['statusAkhir'];
  teknisiNama: string;
  teknisiSignature: string;
  teknisiStempel: string;
  mengetahuiNama: string;
  mengetahuiSignature: string;
  mengetahuiStempel: string;
}

export interface BulkAssetImportRow {
  codeList?: string;
  namaBarang?: string;
  kategori: string;
  brand?: string;
  typeSpec?: string;
  merekModel?: string;
  serialNumber?: string;
  location?: string;
  tanggalBeli?: string;
  hargaPembelian?: number;
  kondisi?: string;
  status?: string;
  departemen?: string;
  picPengguna?: string;
  keterangan?: string;
  nextPmDate?: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  db: AppDatabase;
  currentUser: User | null;
  isAdmin: boolean;
  isOperator: boolean;
  canInputEdit: boolean; // admin & operator
  canDelete: boolean; // admin only
  canManageMaster: boolean; // admin only
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (message: string, type?: ToastMessage['type']) => void;
  // Auth
  login: (identifier: string, password: string) => ActionResult;
  logout: () => void;
  // Assets
  addAsset: (input: AssetInput) => ActionResult;
  updateAsset: (id: string, input: AssetInput) => ActionResult;
  deleteAsset: (id: string) => ActionResult;
  importAssetsBulk: (rows: BulkAssetImportRow[]) => { ok: boolean; importedCount: number; skippedCount: number; error?: string };
  previewNextAssetCode: (kategoriId: string) => string;
  // Preventive Maintenance & Damage Report
  addPmRecord: (input: PmRecordInput) => { ok: boolean; record?: PmRecord; error?: string };
  updateAssetPmSchedule: (assetId: string, nextPmDate: string) => ActionResult;
  reportAssetDamage: (assetId: string, deskripsi: string, setMaintenance: boolean) => ActionResult;
  // Categories
  addCategory: (input: Omit<Category, 'id' | 'createdAt'>) => ActionResult;
  updateCategory: (id: string, input: Omit<Category, 'id' | 'createdAt'>) => ActionResult;
  deleteCategory: (id: string) => ActionResult;
  // Departments
  addDepartment: (input: Omit<Department, 'id' | 'createdAt'>) => ActionResult;
  updateDepartment: (id: string, input: Omit<Department, 'id' | 'createdAt'>) => ActionResult;
  deleteDepartment: (id: string) => ActionResult;
  // Users
  addUser: (input: Omit<User, 'id' | 'createdAt'>) => ActionResult;
  updateUser: (id: string, input: Omit<User, 'id' | 'createdAt'>) => ActionResult;
  deleteUser: (id: string) => ActionResult;
  // Utilities
  getCategoryById: (id: string) => Category | undefined;
  getDepartmentById: (id: string) => Department | undefined;
  restoreDatabase: (data: AppDatabase) => ActionResult;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => loadSessionUserId());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    return db.users.find((u) => u.id === sessionUserId) ?? null;
  }, [db.users, sessionUserId]);

  const isAdmin = currentUser?.role === 'admin';
  const isOperator = currentUser?.role === 'operator';
  const canInputEdit = isAdmin || isOperator;
  const canDelete = isAdmin;
  const canManageMaster = isAdmin;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const getCategoryById = useCallback(
    (id: string) => db.categories.find((c) => c.id === id),
    [db.categories],
  );

  const getDepartmentById = useCallback(
    (id: string) => db.departments.find((d) => d.id === id),
    [db.departments],
  );

  const previewNextAssetCode = useCallback(
    (kategoriId: string) => {
      const cat = db.categories.find((c) => c.id === kategoriId);
      return generateNextAssetCode(cat, db.assets);
    },
    [db.categories, db.assets],
  );

  const makeLog = useCallback(
    (asset: Pick<Asset, 'id' | 'kodeAset' | 'namaBarang'>, action: AssetLogAction, deskripsi: string): AssetLog => {
      const actor = currentUser;
      return {
        id: generateId('log'),
        assetId: asset.id,
        kodeAset: asset.kodeAset,
        namaBarang: asset.namaBarang,
        action,
        deskripsi,
        userId: actor?.id ?? 'system',
        userName: actor?.namaLengkap ?? 'Sistem',
        userRole: actor?.role ?? 'admin',
        timestamp: new Date().toISOString(),
      };
    },
    [currentUser],
  );

  // Auth
  const login = useCallback(
    (identifier: string, password: string): ActionResult => {
      const cleanId = identifier.trim().toLowerCase();
      if (!cleanId || !password) {
        return { ok: false, error: 'Email/username dan password wajib diisi.' };
      }
      const user = db.users.find(
        (u) =>
          (u.email.toLowerCase() === cleanId || u.username.toLowerCase() === cleanId) &&
          u.password === password,
      );
      if (!user) {
        return { ok: false, error: 'Email/username atau password tidak sesuai.' };
      }
      setSessionUserId(user.id);
      saveSessionUserId(user.id);
      notify(`Selamat datang, ${user.namaLengkap}`, 'success');
      return { ok: true };
    },
    [db.users, notify],
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    saveSessionUserId(null);
    notify('Anda telah keluar dari sistem.', 'info');
  }, [notify]);

  // Assets CRUD
  const addAsset = useCallback(
    (input: AssetInput): ActionResult => {
      if (!canInputEdit) return { ok: false, error: 'Akses ditolak: Viewer tidak dapat menambah aset baru.' };
      if (!input.namaBarang.trim()) return { ok: false, error: 'Nama barang wajib diisi.' };
      const cat = db.categories.find((c) => c.id === input.kategoriId);
      if (!cat) return { ok: false, error: 'Kategori aset tidak valid.' };
      const dept = db.departments.find((d) => d.id === input.departemenId);
      if (!dept) return { ok: false, error: 'Departemen tidak valid.' };

      const desiredCode = (input.kodeAset ?? '').trim() || generateNextAssetCode(cat, db.assets);
      if (db.assets.some((a) => a.kodeAset.toLowerCase() === desiredCode.toLowerCase())) {
        return { ok: false, error: `Code List "${desiredCode}" sudah digunakan oleh aset lain.` };
      }

      const brand = input.brand.trim() || '-';
      const typeSpec = input.typeSpec.trim() || '-';
      const namaBarang =
        input.namaBarang.trim() || `${brand !== '-' ? brand : ''} ${typeSpec !== '-' ? typeSpec : ''}`.trim();
      if (!namaBarang) return { ok: false, error: 'Nama barang atau Brand/Type wajib diisi.' };

      const now = new Date().toISOString();
      const autoNextPm = isItCategory(cat)
        ? addMonthsDateStr(input.tanggalBeli || now.slice(0, 10), 6)
        : undefined;
      const newAsset: Asset = {
        id: generateId('ast'),
        kodeAset: desiredCode,
        namaBarang,
        kategoriId: input.kategoriId,
        brand,
        typeSpec,
        merekModel: input.merekModel?.trim() || `${brand} ${typeSpec}`.trim(),
        serialNumber: input.serialNumber.trim() || '-',
        location: input.location.trim() || dept.kode,
        tanggalBeli: input.tanggalBeli,
        hargaPembelian: Number.isFinite(Number(input.hargaPembelian)) ? Math.max(0, Number(input.hargaPembelian)) : 0,
        kondisi: input.kondisi,
        status: input.status,
        departemenId: input.departemenId,
        picPengguna: input.picPengguna.trim() || '-',
        keterangan: input.keterangan.trim(),
        nextPmDate: autoNextPm,
        createdAt: now,
        updatedAt: now,
      };

      const log = makeLog(
        newAsset,
        'Tambah Aset',
        `Aset baru ditambahkan ke kategori ${cat.nama} (${dept.kode}) dengan status ${newAsset.status} dan kondisi ${newAsset.kondisi}.`,
      );

      setDb((prev) => ({
        ...prev,
        assets: [newAsset, ...prev.assets],
        logs: [log, ...prev.logs],
      }));
      notify(`Aset ${newAsset.kodeAset} berhasil ditambahkan.`);
      return { ok: true };
    },
    [db.assets, db.categories, db.departments, canInputEdit, makeLog, notify],
  );

  const updateAsset = useCallback(
    (id: string, input: AssetInput): ActionResult => {
      if (!canInputEdit) return { ok: false, error: 'Akses ditolak: Viewer tidak dapat mengubah data aset.' };
      const existing = db.assets.find((a) => a.id === id);
      if (!existing) return { ok: false, error: 'Data aset tidak ditemukan.' };

      const nextCode = (input.kodeAset ?? existing.kodeAset).trim();
      if (!nextCode) return { ok: false, error: 'Code List wajib diisi.' };
      if (
        db.assets.some(
          (a) => a.id !== id && a.kodeAset.toLowerCase() === nextCode.toLowerCase(),
        )
      ) {
        return { ok: false, error: `Code List "${nextCode}" sudah digunakan oleh aset lain.` };
      }

      const brand = input.brand.trim() || '-';
      const typeSpec = input.typeSpec.trim() || '-';
      const namaBarang =
        input.namaBarang.trim() || `${brand !== '-' ? brand : ''} ${typeSpec !== '-' ? typeSpec : ''}`.trim();
      if (!namaBarang) return { ok: false, error: 'Nama barang atau Brand/Type wajib diisi.' };

      const now = new Date().toISOString();
      const updated: Asset = {
        ...existing,
        kodeAset: nextCode,
        namaBarang,
        kategoriId: input.kategoriId,
        brand,
        typeSpec,
        merekModel: input.merekModel?.trim() || `${brand} ${typeSpec}`.trim(),
        serialNumber: input.serialNumber.trim() || '-',
        location: input.location.trim() || existing.location || '-',
        tanggalBeli: input.tanggalBeli,
        hargaPembelian: Number.isFinite(Number(input.hargaPembelian)) ? Math.max(0, Number(input.hargaPembelian)) : 0,
        kondisi: input.kondisi,
        status: input.status,
        departemenId: input.departemenId,
        picPengguna: input.picPengguna.trim() || '-',
        keterangan: input.keterangan.trim(),
        updatedAt: now,
      };

      const newLogs: AssetLog[] = [];
      const extraNote = input.catatanPerubahan?.trim() ? ` (${input.catatanPerubahan.trim()})` : '';

      const oldDept = db.departments.find((d) => d.id === existing.departemenId)?.kode ?? '-';
      const newDept = db.departments.find((d) => d.id === updated.departemenId)?.kode ?? '-';

      // Detect perbaikan scenario
      const isRepairCompleted =
        (existing.status === 'Maintenance' && updated.status !== 'Maintenance') ||
        (existing.kondisi !== 'Baik' && updated.kondisi === 'Baik');
      const isEnteringRepair =
        existing.status !== 'Maintenance' && updated.status === 'Maintenance';

      if (existing.status !== updated.status || existing.kondisi !== updated.kondisi) {
        if (isRepairCompleted || isEnteringRepair) {
          const parts: string[] = [];
          if (existing.status !== updated.status) {
            parts.push(`Status: ${existing.status} → ${updated.status}`);
          }
          if (existing.kondisi !== updated.kondisi) {
            parts.push(`Kondisi: ${existing.kondisi} → ${updated.kondisi}`);
          }
          newLogs.push(makeLog(updated, 'Perbaikan', `${parts.join('. ')}${extraNote}`));
        } else {
          if (existing.status !== updated.status) {
            newLogs.push(
              makeLog(
                updated,
                'Perubahan Status',
                `Status diubah dari "${existing.status}" menjadi "${updated.status}"${extraNote}`,
              ),
            );
          }
          if (existing.kondisi !== updated.kondisi) {
            newLogs.push(
              makeLog(
                updated,
                'Perubahan Kondisi',
                `Kondisi diubah dari "${existing.kondisi}" menjadi "${updated.kondisi}"${extraNote}`,
              ),
            );
          }
        }
      }

      if (existing.departemenId !== updated.departemenId || existing.picPengguna !== updated.picPengguna) {
        const mutationParts: string[] = [];
        if (existing.departemenId !== updated.departemenId) {
          mutationParts.push(`Departemen: ${oldDept} → ${newDept}`);
        }
        if (existing.picPengguna !== updated.picPengguna) {
          mutationParts.push(`PIC: ${existing.picPengguna || '-'} → ${updated.picPengguna || '-'}`);
        }
        newLogs.push(makeLog(updated, 'Mutasi Departemen/PIC', `${mutationParts.join(' | ')}${extraNote}`));
      }

      const otherChanged =
        existing.namaBarang !== updated.namaBarang ||
        existing.merekModel !== updated.merekModel ||
        existing.serialNumber !== updated.serialNumber ||
        existing.tanggalBeli !== updated.tanggalBeli ||
        existing.keterangan !== updated.keterangan;

      if (otherChanged && newLogs.length === 0) {
        newLogs.push(makeLog(updated, 'Update Data', `Memperbarui informasi detail aset${extraNote}.`));
      }

      if (newLogs.length === 0) {
        newLogs.push(makeLog(updated, 'Update Data', `Menyimpan data aset${extraNote}.`));
      }

      setDb((prev) => ({
        ...prev,
        assets: prev.assets.map((a) => (a.id === id ? updated : a)),
        logs: [...newLogs, ...prev.logs],
      }));
      notify(`Aset ${updated.kodeAset} berhasil diperbarui.`);
      return { ok: true };
    },
    [db.assets, db.departments, canInputEdit, makeLog, notify],
  );

  const deleteAsset = useCallback(
    (id: string): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Hanya Admin (GA/IT) yang dapat menghapus aset.' };
      const existing = db.assets.find((a) => a.id === id);
      if (!existing) return { ok: false, error: 'Aset tidak ditemukan.' };

      const log = makeLog(existing, 'Hapus Aset', `Aset ${existing.kodeAset} (${existing.namaBarang}) dihapus dari inventaris.`);
      setDb((prev) => ({
        ...prev,
        assets: prev.assets.filter((a) => a.id !== id),
        logs: [log, ...prev.logs],
      }));
      notify(`Aset ${existing.kodeAset} telah dihapus.`, 'info');
      return { ok: true };
    },
    [db.assets, isAdmin, makeLog, notify],
  );

  const importAssetsBulk = useCallback(
    (rows: BulkAssetImportRow[]) => {
      if (!isAdmin) {
        return { ok: false, importedCount: 0, skippedCount: rows.length, error: 'Hanya Admin yang dapat melakukan import.' };
      }
      if (rows.length === 0) {
        return { ok: false, importedCount: 0, skippedCount: 0, error: 'Tidak ada baris data yang dapat diimport.' };
      }

      const workingAssets = [...db.assets];
      const createdAssets: Asset[] = [];
      const createdLogs: AssetLog[] = [];
      let skippedCount = 0;
      const now = new Date().toISOString();

      const validKondisi = new Set<Asset['kondisi']>(['Baik', 'Rusak Ringan', 'Rusak Berat']);
      const validStatus = new Set<Asset['status']>(['Tersedia', 'Digunakan', 'Maintenance', 'Disposed']);

      for (const row of rows) {
        const brand = (row.brand ?? '').trim();
        const typeSpec = (row.typeSpec ?? '').trim();
        const fallbackName = `${brand} ${typeSpec}`.trim();
        const nama = (row.namaBarang ?? '').trim() || fallbackName;
        if (!nama) {
          skippedCount += 1;
          continue;
        }
        const catRaw = (row.kategori ?? '').trim().toLowerCase();
        const cat =
          db.categories.find(
            (c) =>
              c.prefix.toLowerCase().replace(/-$/, '') === catRaw.replace(/-$/, '') ||
              c.nama.toLowerCase() === catRaw ||
              catRaw.startsWith(c.prefix.toLowerCase().replace(/-$/, '')) ||
              c.nama.toLowerCase().includes(catRaw),
          ) ?? db.categories[0];

        const deptRaw = (row.departemen ?? row.location ?? '').trim().toLowerCase();
        const dept =
          db.departments.find(
            (d) =>
              d.kode.toLowerCase() === deptRaw ||
              d.nama.toLowerCase() === deptRaw ||
              (deptRaw && d.kode.toLowerCase().includes(deptRaw)) ||
              (deptRaw && deptRaw.includes(d.kode.toLowerCase())),
          ) ?? db.departments[0];

        const rawKondisi = (row.kondisi ?? '').trim() as Asset['kondisi'];
        const kondisi: Asset['kondisi'] = validKondisi.has(rawKondisi) ? rawKondisi : 'Baik';

        const rawStatus = (row.status ?? '').trim() as Asset['status'];
        const status: Asset['status'] = validStatus.has(rawStatus) ? rawStatus : 'Tersedia';

        const tanggalBeli =
          row.tanggalBeli && /^\d{4}-\d{2}-\d{2}$/.test(row.tanggalBeli.trim())
            ? row.tanggalBeli.trim()
            : now.slice(0, 10);

        const nextPmDate =
          row.nextPmDate && /^\d{4}-\d{2}-\d{2}$/.test(row.nextPmDate.trim())
            ? row.nextPmDate.trim()
            : isItCategory(cat)
              ? addMonthsDateStr(tanggalBeli, 6)
              : undefined;

        const manualCode = (row.codeList ?? '').trim();
        const codeTaken =
          manualCode &&
          workingAssets.some((a) => a.kodeAset.toLowerCase() === manualCode.toLowerCase());
        const kodeAset = manualCode && !codeTaken ? manualCode : generateNextAssetCode(cat, workingAssets);

        const finalBrand = brand || (row.merekModel ?? '').split(' ')[0] || '-';
        const finalType = typeSpec || row.merekModel || '-';
        const location = (row.location ?? '').trim() || dept.kode;
        const hargaPembelian =
          typeof row.hargaPembelian === 'number' && Number.isFinite(row.hargaPembelian)
            ? Math.max(0, row.hargaPembelian)
            : 0;

        const newAsset: Asset = {
          id: generateId('ast'),
          kodeAset,
          namaBarang: nama,
          kategoriId: cat.id,
          brand: finalBrand,
          typeSpec: finalType,
          merekModel: `${finalBrand} ${finalType}`.trim(),
          serialNumber: (row.serialNumber ?? '').trim() || '-',
          location,
          tanggalBeli,
          hargaPembelian,
          kondisi,
          status,
          departemenId: dept.id,
          picPengguna: (row.picPengguna ?? '').trim() || '-',
          keterangan: (row.keterangan ?? '').trim(),
          nextPmDate,
          createdAt: now,
          updatedAt: now,
        };
        workingAssets.push(newAsset);
        createdAssets.push(newAsset);
        createdLogs.push(
          makeLog(
            newAsset,
            'Import Excel',
            `Diimport melalui Bulk Upload Excel (${cat.nama} • ${dept.kode} • Status: ${status}).`,
          ),
        );
      }

      if (createdAssets.length === 0) {
        return {
          ok: false,
          importedCount: 0,
          skippedCount,
          error: 'Tidak ada baris valid untuk diimport. Pastikan kolom "Nama Barang" terisi.',
        };
      }

      setDb((prev) => ({
        ...prev,
        assets: [...createdAssets, ...prev.assets],
        logs: [...createdLogs, ...prev.logs],
      }));
      notify(`Berhasil mengimport ${createdAssets.length} aset dari Excel.`, 'success');
      return { ok: true, importedCount: createdAssets.length, skippedCount };
    },
    [db.assets, db.categories, db.departments, isAdmin, makeLog, notify],
  );

  // Preventive Maintenance
  const addPmRecord = useCallback(
    (input: PmRecordInput) => {
      if (!canInputEdit) return { ok: false, error: 'Akses ditolak: hanya Admin & Operator yang dapat mengisi checklist PM.' };
      const asset = db.assets.find((a) => a.id === input.assetId);
      if (!asset) return { ok: false, error: 'Aset tidak ditemukan.' };
      const tanggalPm = input.tanggalPm || new Date().toISOString().slice(0, 10);
      const nextPmDate = input.nextPmDate || addMonthsDateStr(tanggalPm, 6);

      const newRecord: PmRecord = {
        id: generateId('pm'),
        assetId: asset.id,
        kodeAset: asset.kodeAset,
        namaBarang: asset.namaBarang,
        tanggalPm,
        nextPmDate,
        items: input.items,
        catatanTemuan: input.catatanTemuan.trim(),
        statusAkhir: input.statusAkhir,
        teknisiNama: input.teknisiNama.trim() || currentUser?.namaLengkap || 'Teknisi IT',
        teknisiSignature: input.teknisiSignature,
        teknisiStempel: input.teknisiStempel,
        mengetahuiNama: input.mengetahuiNama.trim() || 'Mengetahui',
        mengetahuiSignature: input.mengetahuiSignature,
        mengetahuiStempel: input.mengetahuiStempel,
        createdByUserId: currentUser?.id ?? 'system',
        createdAt: new Date().toISOString(),
      };

      const issueCount = input.items.filter((i) => i.result === 'Perlu Tindakan').length;
      const summaryNote =
        `PM selesai (${input.statusAkhir}). ` +
        (issueCount > 0 ? `${issueCount} item perlu tindakan. ` : 'Seluruh poin pemeriksaan baik. ') +
        `Jadwal PM berikutnya: ${nextPmDate}.` +
        (input.catatanTemuan.trim() ? ` Temuan: ${input.catatanTemuan.trim()}` : '');

      const log = makeLog(asset, 'Preventive Maintenance', summaryNote);

      const updatedKondisi: Asset['kondisi'] =
        input.statusAkhir === 'Perlu Perbaikan'
          ? 'Rusak Ringan'
          : input.statusAkhir === 'Normal / Siap Pakai'
            ? 'Baik'
            : asset.kondisi;

      setDb((prev) => ({
        ...prev,
        pmRecords: [newRecord, ...prev.pmRecords],
        assets: prev.assets.map((a) =>
          a.id === asset.id
            ? {
                ...a,
                lastPmDate: tanggalPm,
                nextPmDate,
                kondisi: updatedKondisi,
                updatedAt: new Date().toISOString(),
              }
            : a,
        ),
        logs: [log, ...prev.logs],
      }));
      notify(`Checklist PM untuk ${asset.kodeAset} tersimpan. Jadwal berikutnya: ${nextPmDate}.`);
      return { ok: true, record: newRecord };
    },
    [currentUser, db.assets, canInputEdit, makeLog, notify],
  );

  const updateAssetPmSchedule = useCallback(
    (assetId: string, nextPmDate: string): ActionResult => {
      if (!canInputEdit) return { ok: false, error: 'Akses ditolak.' };
      if (!nextPmDate) return { ok: false, error: 'Tanggal jadwal PM tidak valid.' };
      const asset = db.assets.find((a) => a.id === assetId);
      if (!asset) return { ok: false, error: 'Aset tidak ditemukan.' };
      const log = makeLog(
        asset,
        'Update Data',
        `Jadwal Preventive Maintenance diubah menjadi ${nextPmDate}.`,
      );
      setDb((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.id === assetId ? { ...a, nextPmDate, updatedAt: new Date().toISOString() } : a,
        ),
        logs: [log, ...prev.logs],
      }));
      notify(`Jadwal PM ${asset.kodeAset} diperbarui ke ${nextPmDate}.`);
      return { ok: true };
    },
    [db.assets, canInputEdit, makeLog, notify],
  );

  const reportAssetDamage = useCallback(
    (assetId: string, deskripsi: string, setMaintenance: boolean): ActionResult => {
      const asset = db.assets.find((a) => a.id === assetId);
      if (!asset) return { ok: false, error: 'Aset tidak ditemukan.' };
      if (!deskripsi.trim()) return { ok: false, error: 'Deskripsi kerusakan wajib diisi.' };

      const statusNote = setMaintenance
        ? ' (Status diubah ke Maintenance, Kondisi: Rusak Ringan)'
        : '';
      const log = makeLog(asset, 'Lapor Kerusakan', `${deskripsi.trim()}${statusNote}`);

      setDb((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.id === assetId && setMaintenance
            ? {
                ...a,
                status: 'Maintenance',
                kondisi: a.kondisi === 'Baik' ? 'Rusak Ringan' : a.kondisi,
                updatedAt: new Date().toISOString(),
              }
            : a,
        ),
        logs: [log, ...prev.logs],
      }));
      notify(`Laporan kerusakan ${asset.kodeAset} berhasil dikirim.`, 'info');
      return { ok: true };
    },
    [db.assets, makeLog, notify],
  );

  // Categories CRUD
  const addCategory = useCallback(
    (input: Omit<Category, 'id' | 'createdAt'>): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      const nama = input.nama.trim();
      const prefix = normalizePrefix(input.prefix);
      if (!nama) return { ok: false, error: 'Nama kategori wajib diisi.' };
      if (db.categories.some((c) => c.prefix.toUpperCase() === prefix.toUpperCase())) {
        return { ok: false, error: `Prefix "${prefix}" sudah digunakan.` };
      }
      const newCat: Category = {
        id: generateId('cat'),
        nama,
        prefix,
        deskripsi: input.deskripsi.trim(),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, categories: [...prev.categories, newCat] }));
      notify(`Kategori "${nama}" berhasil ditambahkan.`);
      return { ok: true };
    },
    [db.categories, isAdmin, notify],
  );

  const updateCategory = useCallback(
    (id: string, input: Omit<Category, 'id' | 'createdAt'>): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      const nama = input.nama.trim();
      const prefix = normalizePrefix(input.prefix);
      if (!nama) return { ok: false, error: 'Nama kategori wajib diisi.' };
      if (db.categories.some((c) => c.id !== id && c.prefix.toUpperCase() === prefix.toUpperCase())) {
        return { ok: false, error: `Prefix "${prefix}" sudah digunakan.` };
      }
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, nama, prefix, deskripsi: input.deskripsi.trim() } : c,
        ),
      }));
      notify(`Kategori "${nama}" berhasil diperbarui.`);
      return { ok: true };
    },
    [db.categories, isAdmin, notify],
  );

  const deleteCategory = useCallback(
    (id: string): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      if (db.assets.some((a) => a.kategoriId === id)) {
        return { ok: false, error: 'Kategori tidak dapat dihapus karena masih digunakan oleh data aset.' };
      }
      setDb((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }));
      notify('Kategori berhasil dihapus.', 'info');
      return { ok: true };
    },
    [db.assets, isAdmin, notify],
  );

  // Departments CRUD
  const addDepartment = useCallback(
    (input: Omit<Department, 'id' | 'createdAt'>): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      const kode = input.kode.trim();
      const nama = input.nama.trim();
      if (!kode || !nama) return { ok: false, error: 'Kode dan nama departemen wajib diisi.' };
      if (db.departments.some((d) => d.kode.toLowerCase() === kode.toLowerCase())) {
        return { ok: false, error: `Kode departemen "${kode}" sudah ada.` };
      }
      const newDept: Department = {
        id: generateId('dept'),
        kode,
        nama,
        deskripsi: input.deskripsi.trim(),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, departments: [...prev.departments, newDept] }));
      notify(`Departemen "${kode}" berhasil ditambahkan.`);
      return { ok: true };
    },
    [db.departments, isAdmin, notify],
  );

  const updateDepartment = useCallback(
    (id: string, input: Omit<Department, 'id' | 'createdAt'>): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      const kode = input.kode.trim();
      const nama = input.nama.trim();
      if (!kode || !nama) return { ok: false, error: 'Kode dan nama departemen wajib diisi.' };
      if (db.departments.some((d) => d.id !== id && d.kode.toLowerCase() === kode.toLowerCase())) {
        return { ok: false, error: `Kode departemen "${kode}" sudah ada.` };
      }
      setDb((prev) => ({
        ...prev,
        departments: prev.departments.map((d) =>
          d.id === id ? { ...d, kode, nama, deskripsi: input.deskripsi.trim() } : d,
        ),
      }));
      notify(`Departemen "${kode}" berhasil diperbarui.`);
      return { ok: true };
    },
    [db.departments, isAdmin, notify],
  );

  const deleteDepartment = useCallback(
    (id: string): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      if (db.assets.some((a) => a.departemenId === id)) {
        return { ok: false, error: 'Departemen tidak dapat dihapus karena masih terkait dengan data aset.' };
      }
      if (db.users.some((u) => u.departemenId === id)) {
        return { ok: false, error: 'Departemen tidak dapat dihapus karena masih digunakan oleh user.' };
      }
      setDb((prev) => ({ ...prev, departments: prev.departments.filter((d) => d.id !== id) }));
      notify('Departemen berhasil dihapus.', 'info');
      return { ok: true };
    },
    [db.assets, db.users, isAdmin, notify],
  );

  // Users CRUD
  const addUser = useCallback(
    (input: Omit<User, 'id' | 'createdAt'>): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      const username = input.username.trim().toLowerCase();
      const email = input.email.trim().toLowerCase();
      if (!username || !email || !input.password || !input.namaLengkap.trim()) {
        return { ok: false, error: 'Semua field wajib diisi.' };
      }
      if (db.users.some((u) => u.username.toLowerCase() === username || u.email.toLowerCase() === email)) {
        return { ok: false, error: 'Username atau email sudah terdaftar.' };
      }
      const newUser: User = {
        id: generateId('usr'),
        username,
        email,
        password: input.password,
        namaLengkap: input.namaLengkap.trim(),
        role: input.role,
        departemenId: input.departemenId,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, users: [...prev.users, newUser] }));
      notify(`User "${newUser.namaLengkap}" berhasil ditambahkan.`);
      return { ok: true };
    },
    [db.users, isAdmin, notify],
  );

  const updateUser = useCallback(
    (id: string, input: Omit<User, 'id' | 'createdAt'>): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      const username = input.username.trim().toLowerCase();
      const email = input.email.trim().toLowerCase();
      if (!username || !email || !input.namaLengkap.trim()) {
        return { ok: false, error: 'Nama, username, dan email wajib diisi.' };
      }
      if (
        db.users.some(
          (u) => u.id !== id && (u.username.toLowerCase() === username || u.email.toLowerCase() === email),
        )
      ) {
        return { ok: false, error: 'Username atau email sudah terdaftar.' };
      }
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === id
            ? {
                ...u,
                username,
                email,
                namaLengkap: input.namaLengkap.trim(),
                role: input.role,
                departemenId: input.departemenId,
                password: input.password ? input.password : u.password,
              }
            : u,
        ),
      }));
      notify(`Data user "${input.namaLengkap.trim()}" berhasil diperbarui.`);
      return { ok: true };
    },
    [db.users, isAdmin, notify],
  );

  const deleteUser = useCallback(
    (id: string): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Akses ditolak.' };
      if (currentUser?.id === id) {
        return { ok: false, error: 'Anda tidak dapat menghapus akun yang sedang login.' };
      }
      setDb((prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== id) }));
      notify('User berhasil dihapus.', 'info');
      return { ok: true };
    },
    [currentUser?.id, isAdmin, notify],
  );

  const restoreDatabase = useCallback(
    (data: AppDatabase): ActionResult => {
      if (!isAdmin) return { ok: false, error: 'Hanya Admin (GA/IT) yang dapat melakukan restore.' };
      setDb(data);
      saveDatabase(data);
      if (currentUser && !data.users.some((u) => u.id === currentUser.id)) {
        const fallbackAdmin = data.users.find((u) => u.role === 'admin') ?? data.users[0] ?? null;
        setSessionUserId(fallbackAdmin?.id ?? null);
        saveSessionUserId(fallbackAdmin?.id ?? null);
      }
      notify(`Database berhasil dipulihkan (${data.assets.length} aset).`, 'success');
      return { ok: true };
    },
    [currentUser, isAdmin, notify],
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetDatabase();
    setDb(fresh);
    notify('Data demo berhasil direset ke awal.', 'info');
  }, [notify]);

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      currentUser,
      isAdmin,
      isOperator,
      canInputEdit,
      canDelete,
      canManageMaster,
      toasts,
      dismissToast,
      notify,
      login,
      logout,
      addAsset,
      updateAsset,
      deleteAsset,
      importAssetsBulk,
      previewNextAssetCode,
      addPmRecord,
      updateAssetPmSchedule,
      reportAssetDamage,
      addCategory,
      updateCategory,
      deleteCategory,
      addDepartment,
      updateDepartment,
      deleteDepartment,
      addUser,
      updateUser,
      deleteUser,
      getCategoryById,
      getDepartmentById,
      restoreDatabase,
      resetDemoData,
    }),
    [
      db,
      currentUser,
      isAdmin,
      isOperator,
      canInputEdit,
      canDelete,
      canManageMaster,
      toasts,
      dismissToast,
      notify,
      login,
      logout,
      addAsset,
      updateAsset,
      deleteAsset,
      importAssetsBulk,
      previewNextAssetCode,
      addPmRecord,
      updateAssetPmSchedule,
      reportAssetDamage,
      addCategory,
      updateCategory,
      deleteCategory,
      addDepartment,
      updateDepartment,
      deleteDepartment,
      addUser,
      updateUser,
      deleteUser,
      getCategoryById,
      getDepartmentById,
      restoreDatabase,
      resetDemoData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
