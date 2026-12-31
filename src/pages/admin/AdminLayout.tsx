import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Layers,
  Gift,
  ShoppingCart,
  Users,
  Image as ImageIcon,
  FileText,
  Megaphone,
  MessageSquareText,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'لوحة المؤشرات', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'الطلبات', icon: ShoppingCart },
  { to: '/admin/support', label: 'الدعم المباشر', icon: MessageSquareText },
  { to: '/admin/products', label: 'المنتجات', icon: Package },
  { to: '/admin/categories', label: 'الفئات', icon: FolderTree },
  { to: '/admin/collections', label: 'المجموعات', icon: Layers },
  { to: '/admin/bundles', label: 'الباقات', icon: Gift },
  { to: '/admin/customers', label: 'العملاء', icon: Users },
  { to: '/admin/media', label: 'مكتبة الوسائط', icon: ImageIcon },
  { to: '/admin/content', label: 'المحتوى والمجلة', icon: FileText },
  { to: '/admin/promotions', label: 'العروض الترويجية', icon: Megaphone },
  { to: '/admin/settings', label: 'الإعدادات وواتساب', icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const renderLinks = (onSelect?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {ADMIN_LINKS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-brand-gold text-brand-brown font-semibold'
                  : 'text-brand-canvas/80 hover:bg-brand-canvas/10'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-brand-canvas text-brand-brown" dir="rtl">
      <aside className="hidden w-64 shrink-0 flex-col border-e border-brand-border bg-brand-brown text-brand-canvas lg:flex">
        <div className="border-b border-brand-canvas/15 px-6 py-5">
          <Link to="/" className="font-en-serif text-xl font-semibold tracking-[0.16em] text-brand-gold">
            MR PROTEIN
          </Link>
          <p className="mt-1 text-xs text-brand-canvas/65">لوحة الإدارة</p>
        </div>

        {renderLinks()}

        <div className="border-t border-brand-canvas/15 p-4 text-xs">
          <p className="truncate text-brand-canvas/70">{user?.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-[2px] border border-brand-canvas/25 px-3 py-2 text-brand-canvas hover:bg-brand-canvas/10"
          >
            <LogOut className="h-4 w-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-brand-brown/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-brand-brown text-brand-canvas shadow-editorial">
            <div className="flex items-center justify-between border-b border-brand-canvas/15 px-5 py-4">
              <span className="font-en-serif text-lg font-semibold text-brand-gold">MR PROTEIN</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-brand-canvas"
                aria-label="إغلاق القائمة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
            <div className="border-t border-brand-canvas/15 p-4 text-xs">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-[2px] border border-brand-canvas/25 px-3 py-2 text-brand-canvas"
              >
                <LogOut className="h-4 w-4" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-brand-border bg-brand-surface px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center text-brand-brown"
            aria-label="فتح قائمة الإدارة"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-en-serif text-lg font-semibold text-brand-brown">MR PROTEIN Admin</span>
          <button type="button" onClick={handleLogout} className="text-xs text-brand-error">
            خروج
          </button>
        </header>
        <main className="flex-1 p-6 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
