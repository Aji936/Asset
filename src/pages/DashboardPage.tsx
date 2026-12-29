import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileDown,
  FileSpreadsheet,
  Filter,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { AssetDetailModal } from '../components/AssetDetailModal';
import { AssetFormModal } from '../components/AssetFormModal';
import { DamageReportModal } from '../components/DamageReportModal';
import { ImportExcelModal } from '../components/ImportExcelModal';
import { PmChecklistModal } from '../components/PmChecklistModal';
import { QrLabelModal } from '../components/QrLabelModal';
import { ConditionBadge, StatusBadge } from '../components/ui/Badges';
import { useApp } from '../context/AppContext';
import type { Asset, AssetStatus, PageRoute } from '../types';
import { exportAssetsToExcel } from '../utils/excel';
import { cn } from '../utils/format';
import { exportAssetsToPdf } from '../utils/pdf';

interface DashboardPageProps {
  onNavigate: (page: PageRoute) => void;
}

const STATUS_FILTERS: Array<AssetStatus | 'ALL'> = [
  'ALL',
  'Tersedia',
  'Digunakan',
  'Maintenance',
  'Disposed',
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { db, canInputEdit, canDelete, canManageMaster, deleteAsset, getCategoryById, getDepartmentById } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<AssetStatus | 'ALL'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>();
    for (const a of db.assets) {
      if (a.location && a.location.trim() && a.location !== '-') set.add(a.location.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [db.assets]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [detailAsset, setDetailAsset] = useState<Asset | null>(null);
  const [labelAssets, setLabelAssets] = useState<Asset[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [pmAsset, setPmAsset] = useState<Asset | null>(null);
  const [damageAsset, setDamageAsset] = useState<Asset | null>(null);

  // Summary statistics
  const stats = useMemo(() => {
    const total = db.assets.length;
    const digunakan = db.assets.filter((a) => a.status === 'Digunakan').length;
    const tersedia = db.assets.filter((a) => a.status === 'Tersedia').length;
    const maintenanceRusak = db.assets.filter(
      (a) => a.status === 'Maintenance' || a.kondisi !== 'Baik',
    ).length;
    return { total, digunakan, tersedia, maintenanceRusak };
  }, [db.assets]);

  // Filtered assets
  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.assets.filter((asset) => {
      if (categoryFilter !== 'ALL' && asset.kategoriId !== categoryFilter) return false;
      if (locationFilter !== 'ALL' && (asset.location || '').trim() !== locationFilter) return false;
      if (statusFilter !== 'ALL' && asset.status !== statusFilter) return false;
      if (!q) return true;
      const cat = getCategoryById(asset.kategoriId)?.nama ?? '';
      const dept = getDepartmentById(asset.departemenId)?.kode ?? '';
      return (
        asset.kodeAset.toLowerCase().includes(q) ||
        asset.namaBarang.toLowerCase().includes(q) ||
        (asset.brand ?? '').toLowerCase().includes(q) ||
        (asset.typeSpec ?? '').toLowerCase().includes(q) ||
        (asset.location ?? '').toLowerCase().includes(q) ||
        asset.serialNumber.toLowerCase().includes(q) ||
        asset.picPengguna.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        dept.toLowerCase().includes(q)
      );
    });
  }, [db.assets, search, categoryFilter, locationFilter, statusFilter, getCategoryById, getDepartmentById]);

  const allFilteredSelected =
    filteredAssets.length > 0 && filteredAssets.every((a) => selectedIds.includes(a.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAssets.map((a) => a.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleOpenEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setFormOpen(true);
  };

  const handleDelete = (asset: Asset) => {
    if (
      window.confirm(
        `Hapus aset ${asset.kodeAset} (${asset.namaBarang})? Riwayat penghapusan tetap tercatat.`,
      )
    ) {
      deleteAsset(asset.id);
      setSelectedIds((prev) => prev.filter((id) => id !== asset.id));
    }
  };

  const handlePrintSelected = () => {
    const selected = db.assets.filter((a) => selectedIds.includes(a.id));
    if (selected.length > 0) {
      setLabelAssets(selected);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setLocationFilter('ALL');
    setStatusFilter('ALL');
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    categoryFilter !== 'ALL' ||
    locationFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const statCards = [
    {
      label: 'Total Aset',
      value: stats.total,
      icon: Package,
      color: 'text-slate-700',
      bg: 'bg-slate-100',
      border: 'border-slate-200',
      sub: 'Seluruh unit terdaftar',
    },
    {
      label: 'Aset Digunakan',
      value: stats.digunakan,
      icon: CheckCircle2,
      color: 'text-blue-700',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
      sub: 'Aktif di departemen',
    },
    {
      label: 'Aset Tersedia',
      value: stats.tersedia,
      icon: Package,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
      sub: 'Siap dialokasikan',
    },
    {
      label: 'Maintenance / Rusak',
      value: stats.maintenanceRusak,
      icon: Wrench,
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      sub: 'Perlu tindak lanjut',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Dashboard & Inventaris Aset
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {canManageMaster
              ? 'Kelola data aset, pantau status, import/export, dan cetak label QR Code.'
              : canInputEdit
                ? 'Input aset baru, perbarui data aset, scan barcode/QR, dan isi checklist PM.'
                : 'Lihat daftar aset inventaris, detail barang, dan scan barcode/QR.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition-colors cursor-pointer"
          >
            <QrCode className="h-4 w-4 text-blue-600" />
            Scan Barcode/QR
          </button>
          {canManageMaster && (
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Import Excel
            </button>
          )}
          {canInputEdit && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handlePrintSelected}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3.5 py-2.5 text-sm font-semibold text-blue-700 transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak Label ({selectedIds.length})
            </button>
          )}
          {canInputEdit && (
            <button
              type="button"
              onClick={() => onNavigate('new-asset')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Input Aset Baru
            </button>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={cn(
                'rounded-2xl bg-white border p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-sm',
                card.border,
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs sm:text-sm font-medium text-slate-500">{card.label}</div>
                <div className={cn('rounded-xl p-2 shrink-0', card.bg)}>
                  <Icon className={cn('h-4 w-4 sm:h-5 sm:w-5', card.color)} />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {card.value}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-slate-400">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode aset, nama barang, merek, serial number, atau PIC..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:w-auto lg:flex">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                aria-label="Filter Category"
              >
                <option value="ALL">Semua Category</option>
                {db.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.prefix.replace(/-$/, '')} — {cat.nama}
                  </option>
                ))}
              </select>

              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none max-w-[240px]"
                aria-label="Filter Location"
              >
                <option value="ALL">Semua Location</option>
                {uniqueLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AssetStatus | 'ALL')}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                aria-label="Filter Status"
              >
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'ALL' ? 'Semua Status' : s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5" />
              <span>
                Menampilkan <strong className="text-slate-800">{filteredAssets.length}</strong> dari{' '}
                {db.assets.length} aset
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="ml-2 text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canManageMaster && filteredAssets.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => exportAssetsToExcel(filteredAssets, db.categories, db.departments)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAssetsToPdf(filteredAssets, db.categories, db.departments, 'landscape')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                    title="Export PDF Landscape (1 halaman)"
                  >
                    <FileDown className="h-3.5 w-3.5 text-rose-600" />
                    PDF Landscape
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAssetsToPdf(filteredAssets, db.categories, db.departments, 'portrait')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                    title="Export PDF Portrait (1 halaman)"
                  >
                    <FileDown className="h-3.5 w-3.5 text-blue-600" />
                    PDF Portrait
                  </button>
                </>
              )}
              {canInputEdit && filteredAssets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLabelAssets(filteredAssets)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:text-blue-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak Label ({filteredAssets.length})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                {canInputEdit && (
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      aria-label="Pilih semua aset"
                    />
                  </th>
                )}
                <th className="py-3 px-4 font-semibold">Code List</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Brand</th>
                <th className="py-3 px-4 font-semibold">Type / Specification</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td
                    colSpan={canInputEdit ? 8 : 7}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada data aset yang sesuai dengan pencarian atau filter.
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset) => {
                  const cat = getCategoryById(asset.kategoriId);
                  const dept = getDepartmentById(asset.departemenId);
                  const checked = selectedIds.includes(asset.id);
                  return (
                    <tr
                      key={asset.id}
                      className={cn(
                        'hover:bg-slate-50/80 transition-colors',
                        checked && 'bg-blue-50/40',
                      )}
                    >
                      {canInputEdit && (
                        <td className="py-3.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(asset.id)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            aria-label={`Pilih ${asset.kodeAset}`}
                          />
                        </td>
                      )}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailAsset(asset)}
                          className="font-mono text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                        >
                          {asset.kodeAset}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 mr-1.5">
                          {cat ? cat.prefix.replace(/-$/, '') : '-'}
                        </span>
                        <span className="text-xs text-slate-700">{cat?.nama ?? '-'}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-900">
                        {asset.brand || '-'}
                      </td>
                      <td className="py-3.5 px-4 min-w-[200px] max-w-[280px]">
                        <div className="text-sm font-medium text-slate-900 truncate" title={asset.typeSpec || asset.namaBarang}>
                          {asset.typeSpec || asset.merekModel || '-'}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{asset.namaBarang}</div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[170px] max-w-[230px]">
                        <div className="text-xs font-semibold text-slate-800 truncate" title={asset.location || dept?.kode}>
                          {asset.location || dept?.kode || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {dept?.kode ?? '-'} • {asset.picPengguna || '-'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={asset.status} />
                          <ConditionBadge condition={asset.kondisi} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailAsset(asset)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                            title="Lihat Detail"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canInputEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => setLabelAssets([asset])}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                title="Cetak Label QR"
                              >
                                <Printer className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(asset)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                                title="Edit Aset"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(asset)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              title="Hapus Aset"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredAssets.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-slate-500">
              Tidak ada data aset yang cocok.
            </div>
          ) : (
            filteredAssets.map((asset) => {
              const cat = getCategoryById(asset.kategoriId);
              const dept = getDepartmentById(asset.departemenId);
              return (
                <div key={asset.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="inline-block font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                          {asset.kodeAset}
                        </span>
                        <span className="inline-block text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                          {cat ? `${cat.prefix.replace(/-$/, '')} - ${cat.nama}` : '-'}
                        </span>
                      </div>
                      <h3 className="font-semibold text-slate-900 text-sm leading-snug">
                        {asset.brand || '-'} — {asset.namaBarang}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {asset.typeSpec || asset.merekModel || '-'}
                      </p>
                    </div>
                    <StatusBadge status={asset.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="truncate max-w-[70%]">
                      <strong>{asset.location || dept?.kode || '-'}</strong>
                    </span>
                    <ConditionBadge condition={asset.kondisi} />
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setDetailAsset(asset)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </button>
                    {canInputEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => setLabelAssets([asset])}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          QR
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(asset)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(asset)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 cursor-pointer"
                        aria-label="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modals */}
      <AssetFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingAsset(null);
        }}
        editingAsset={editingAsset}
      />

      <AssetDetailModal
        asset={detailAsset}
        onClose={() => setDetailAsset(null)}
        onEdit={canInputEdit ? handleOpenEdit : undefined}
        onPrintLabel={canInputEdit ? (a) => setLabelAssets([a]) : undefined}
        onStartPm={canInputEdit ? (a) => setPmAsset(a) : undefined}
        onReportDamage={canInputEdit ? (a) => setDamageAsset(a) : undefined}
      />

      <ImportExcelModal open={importOpen} onClose={() => setImportOpen(false)} />

      <PmChecklistModal asset={pmAsset} onClose={() => setPmAsset(null)} />

      <DamageReportModal asset={damageAsset} onClose={() => setDamageAsset(null)} />

      <QrLabelModal
        open={labelAssets.length > 0}
        onClose={() => setLabelAssets([])}
        assets={labelAssets}
      />
    </div>
  );
};
