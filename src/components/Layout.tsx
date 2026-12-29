import React, { useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  ClipboardPlus,
  Database,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  RotateCcw,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageRoute } from '../types';
import { cn } from '../utils/format';
import { RoleBadge } from './ui/Badges';

interface LayoutProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  children: React.ReactNode;
}

interface NavItem {
  id: PageRoute;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
  editorOnly?: boolean; // admin & operator
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard & Aset', shortLabel: 'Aset', icon: LayoutDashboard },
  { id: 'new-asset', label: 'Input Aset Baru', shortLabel: 'Input', icon: ClipboardPlus, editorOnly: true },
  { id: 'maintenance', label: 'Maintenance / PM', shortLabel: 'PM', icon: ClipboardCheck },
  { id: 'scan', label: 'Scan Barcode / QR', shortLabel: 'Scan', icon: QrCode },
  { id: 'logs', label: 'Riwayat Aset', shortLabel: 'Riwayat', icon: History },
  { id: 'categories', label: 'Kategori Aset', shortLabel: 'Kategori', icon: Tags, adminOnly: true },
  { id: 'departments', label: 'Departemen', shortLabel: 'Dept.', icon: Building2, adminOnly: true },
  { id: 'users', label: 'Kelola User', shortLabel: 'Users', icon: Users, adminOnly: true },
  { id: 'backup', label: 'Backup & Restore', shortLabel: 'Backup', icon: Database, adminOnly: true },
];

export const Layout: React.FC<LayoutProps> = ({ currentPage, onNavigate, children }) => {
  const { currentUser, isAdmin, canInputEdit, logout, resetDemoData } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => (!item.adminOnly || isAdmin) && (!item.editorOnly || canInputEdit),
  );
  const mobileBottomItems = visibleItems.slice(0, 4);

  const handleSelect = (id: PageRoute) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 no-print">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-800">
          <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
            <Package className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base tracking-tight leading-none text-white">AssetFlow</div>
            <div className="text-[11px] text-slate-400 mt-1">Inventaris Kantor</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Menu Utama
          </div>
          {visibleItems
            .filter((i) => !i.adminOnly)
            .map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                  )}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

          {isAdmin && (
            <>
              <div className="px-3 pt-5 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Master Data (Admin)
              </div>
              {visibleItems
                .filter((i) => i.adminOnly)
                .map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                      )}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
            </>
          )}
        </nav>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-3 py-2.5 rounded-xl bg-slate-800/80">
            <div className="text-sm font-semibold text-white truncate">
              {currentUser?.namaLengkap}
            </div>
            <div className="text-xs text-slate-400 truncate mt-0.5">{currentUser?.email}</div>
            <div className="mt-2">
              {currentUser && <RoleBadge role={currentUser.role} />}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset seluruh data ke data demo awal?')) {
                    resetDemoData();
                  }
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                title="Reset Data Demo"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 h-14 flex items-center justify-between shadow-sm pt-safe no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <Package className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm leading-none">AssetFlow</div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {currentUser?.namaLengkap}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {canInputEdit && (
            <button
              type="button"
              onClick={() => handleSelect('new-asset')}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              aria-label="Input Aset Baru"
            >
              <ClipboardPlus className="h-3.5 w-3.5" />
              Input
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSelect('scan')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
            aria-label="Scan QR"
          >
            <QrCode className="h-3.5 w-3.5" />
            Scan
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg text-slate-200 hover:bg-slate-800 cursor-pointer"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 w-72 max-w-[85vw] bg-slate-900 text-slate-100 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 h-14 border-b border-slate-800">
              <span className="font-semibold text-sm">Menu Navigasi</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                    )}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-800 space-y-3">
              <div>
                <div className="text-sm font-semibold text-white">{currentUser?.namaLengkap}</div>
                <div className="text-xs text-slate-400">{currentUser?.email}</div>
                <div className="mt-2">{currentUser && <RoleBadge role={currentUser.role} />}</div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset seluruh data ke data demo awal?')) {
                      resetDemoData();
                      setMobileMenuOpen(false);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Data Demo
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-rose-500/15 text-rose-200 text-sm font-medium cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 flex items-center justify-around px-2 pt-1.5 pb-safe no-print">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-1.5 px-3 rounded-xl text-[11px] font-medium transition-colors cursor-pointer min-w-[64px]',
                active ? 'text-blue-600' : 'text-slate-500',
              )}
            >
              <Icon className={cn('h-5 w-5', active && 'text-blue-600')} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-3 rounded-xl text-[11px] font-medium text-slate-500 cursor-pointer min-w-[64px]"
        >
          <Menu className="h-5 w-5" />
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
};
