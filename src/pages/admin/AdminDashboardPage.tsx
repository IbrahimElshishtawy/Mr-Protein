import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetchAll } from '@/services/adminService';
import type { OrderRecord, Product } from '@/types';

export function AdminDashboardPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void Promise.all([
      adminFetchAll<OrderRecord>('orders', 'createdAt'),
      adminFetchAll<Product>('products'),
    ])
      .then(([ord, prod]) => {
        setOrders(ord);
        setProducts(prod);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'تعذر تحميل البيانات'));
  }, []);

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const confirmedCount = orders.filter((o) => o.status === 'confirmed').length;
  const outOfStockCount = products.filter((p) => p.availability === 'out_of_stock').length;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-brand-brown">لوحة المؤشرات</h1>
        <p className="mt-1 text-sm text-brand-taupe">نظرة عامة على الطلبات والكتالوج المباشر من Firestore</p>
      </header>

      {error && (
        <div className="border border-brand-error bg-brand-error/10 p-4 text-sm text-brand-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-brand-border bg-brand-surface p-5">
          <p className="text-xs text-brand-taupe">بانتظار تأكيد واتساب</p>
          <p className="mt-2 text-3xl font-semibold text-brand-warning">{pendingCount}</p>
        </div>
        <div className="border border-brand-border bg-brand-surface p-5">
          <p className="text-xs text-brand-taupe">طلبات مؤكدة</p>
          <p className="mt-2 text-3xl font-semibold text-brand-success">{confirmedCount}</p>
        </div>
        <div className="border border-brand-border bg-brand-surface p-5">
          <p className="text-xs text-brand-taupe">إجمالي المنتجات</p>
          <p className="mt-2 text-3xl font-semibold text-brand-brown">{products.length}</p>
        </div>
        <div className="border border-brand-border bg-brand-surface p-5">
          <p className="text-xs text-brand-taupe">منتجات نافدة</p>
          <p className="mt-2 text-3xl font-semibold text-brand-error">{outOfStockCount}</p>
        </div>
      </div>

      <section className="border border-brand-border bg-brand-canvas p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-brand-brown">أحدث الطلبات</h2>
          <Link to="/admin/orders" className="text-xs font-medium text-brand-gold-accessible underline">
            إدارة جميع الطلبات
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-brand-taupe">لا توجد طلبات مسجلة حتى الآن.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-brand-border text-xs text-brand-taupe">
                  <th className="py-2 text-start">الرقم المرجعي</th>
                  <th className="py-2 text-start">العميل</th>
                  <th className="py-2 text-start">المحافظة</th>
                  <th className="py-2 text-start">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-mono text-xs">{o.orderRef}</td>
                    <td className="py-3">{o.customer.customerName}</td>
                    <td className="py-3">{o.customer.governorate}</td>
                    <td className="py-3 text-xs">{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
