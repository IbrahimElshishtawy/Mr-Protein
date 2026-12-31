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
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'لوحة المؤشرات', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'الطلبات', icon: ShoppingCart },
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

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="flex min-h-screen bg-brand-canvas text-brand-brown" dir="rtl">
      <aside className="hidden w-64 shrink-0 flex-col border-e border-brand-border bg-brand-brown text-brand-canvas lg:flex">
        <div className="border-b border-brand-canvas/15 px-6 py-5">
          <Link to="/" className="font-en-serif text-xl font-semibold tracking-[0.16em] text-brand-gold">
            MR PROTEIN
          </Link>
          <p className="mt-1 text-xs text-brand-canvas/65">لوحة الإدارة</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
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

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-brand-border bg-brand-surface px-6 py-3 lg:hidden">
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
