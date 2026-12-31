import { useEffect, useState } from 'react';
import { adminFetchAll } from '@/services/adminService';
import type { CustomerSummary } from '@/types';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);

  useEffect(() => {
    void adminFetchAll<CustomerSummary>('customers', 'lastOrderAt').then(setCustomers).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-brand-brown">سجل العملاء</h1>
      <div className="overflow-x-auto border border-brand-border bg-brand-canvas">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-brand-border bg-brand-surface text-xs text-brand-taupe">
            <tr>
              <th className="p-3 text-start">الاسم</th>
              <th className="p-3 text-start">الهاتف</th>
              <th className="p-3 text-start">المحافظة / المدينة</th>
              <th className="p-3 text-start">عدد الطلبات</th>
              <th className="p-3 text-start">آخر طلب</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3 font-mono text-xs">{c.phone}</td>
                <td className="p-3">{c.governorate} - {c.city}</td>
                <td className="p-3">{c.ordersCount}</td>
                <td className="p-3 font-mono text-xs">{c.lastOrderRef}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
