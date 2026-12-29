import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Package, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { login } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = login(identifier, password);
    if (!result.ok) {
      setError(result.error ?? 'Gagal masuk.');
    }
  };

  const fillDemo = (email: string, pass: string) => {
    setIdentifier(email);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 mb-3">
            <Package className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">AssetFlow</h1>
          <p className="text-sm text-slate-300 mt-1">
            Sistem Manajemen Aset Inventaris Kantor
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">Masuk ke Akun Anda</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Gunakan email atau username yang terdaftar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email atau Username
              </label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@kantor.id atau admin"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-2.5 text-sm shadow-sm transition-colors cursor-pointer mt-2"
            >
              Masuk
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Akun Demo Cepat (3 Level RBAC)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin@kantor.id', 'admin123')}
                className="flex flex-col gap-0.5 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 p-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span className="text-xs font-bold text-indigo-900">Admin</span>
                </div>
                <div className="text-[10px] text-slate-600 truncate">admin@kantor.id</div>
                <div className="text-[10px] font-mono text-slate-400">admin123</div>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('operator@kantor.id', 'operator123')}
                className="flex flex-col gap-0.5 rounded-xl border border-cyan-200 bg-cyan-50/50 hover:bg-cyan-50 p-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5 text-cyan-700 shrink-0" />
                  <span className="text-xs font-bold text-cyan-900">Operator</span>
                </div>
                <div className="text-[10px] text-slate-600 truncate">operator@kantor.id</div>
                <div className="text-[10px] font-mono text-slate-400">operator123</div>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('viewer@kantor.id', 'viewer123')}
                className="flex flex-col gap-0.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-800">Viewer</span>
                </div>
                <div className="text-[10px] text-slate-600 truncate">viewer@kantor.id</div>
                <div className="text-[10px] font-mono text-slate-400">viewer123</div>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-5">
          Data tersimpan lokal di perangkat (siap diintegrasikan ke API / APK).
        </p>
      </div>
    </div>
  );
};
