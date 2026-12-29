import React, { useState } from 'react';
import { Edit3, Plus, Tags, Trash2 } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import type { Category } from '../types';
import { normalizePrefix } from '../utils/format';

export const CategoriesPage: React.FC = () => {
  const { db, addCategory, updateCategory, deleteCategory } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [nama, setNama] = useState('');
  const [prefix, setPrefix] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditing(null);
    setNama('');
    setPrefix('');
    setDeskripsi('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setNama(cat.nama);
    setPrefix(cat.prefix);
    setDeskripsi(cat.deskripsi);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = editing
      ? updateCategory(editing.id, { nama, prefix, deskripsi })
      : addCategory({ nama, prefix, deskripsi });
    if (!result.ok) {
      setError(result.error ?? 'Gagal menyimpan kategori.');
      return;
    }
    setModalOpen(false);
  };

  const handleDelete = (cat: Category) => {
    if (window.confirm(`Hapus kategori "${cat.nama}" (${cat.prefix})?`)) {
      const res = deleteCategory(cat.id);
      if (!res.ok) window.alert(res.error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Kategori Aset
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Atur kategori beserta kode prefix otomatis untuk penomoran aset (contoh: IT-, FRN-, KND-).
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Kategori
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.categories.map((cat) => {
          const count = db.assets.filter((a) => a.kategoriId === cat.id).length;
          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Tags className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 text-sm">{cat.nama}</h3>
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {cat.prefix}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                    {count} aset
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {cat.deskripsi || 'Tidak ada deskripsi.'}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-700 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori Aset' : 'Tambah Kategori Aset'}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Kategori <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Elektronik"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Prefix Kode Otomatis <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="Contoh: ELK"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              required
            />
            <p className="text-xs text-slate-500 mt-1">
              Format tersimpan: <strong className="font-mono text-blue-700">{normalizePrefix(prefix || 'AST')}0001</strong>
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Deskripsi
            </label>
            <textarea
              rows={2}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Keterangan singkat kategori"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
