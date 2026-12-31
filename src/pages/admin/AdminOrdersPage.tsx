import { useEffect, useState } from 'react';
import { MessageCircle, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { adminFetchAll, adminFetchOrderHistory, adminUpdateOrderStatus } from '@/services/adminService';
import { buildWhatsAppUrl } from '@/services/whatsappService';
import type { OrderRecord, OrderStatus, OrderStatusHistoryEntry } from '@/types';
import { Button } from '@/components/ui/Button';

const STATUSES: OrderStatus[] = [
  'pending',
  'contacted',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

export function AdminOrdersPage() {
  const { getIdToken } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [history, setHistory] = useState<OrderStatusHistoryEntry[]>([]);
  const [adminNotes, setAdminNotes] = useState('');
  const [publicNote, setPublicNote] = useState('');
  const [newStatus, setNewStatus] = useState<OrderStatus>('pending');
  const [feedback, setFeedback] = useState('');

  const loadOrders = () => {
    void adminFetchAll<OrderRecord>('orders', 'createdAt')
      .then(setOrders)
      .catch((e) => setFeedback(e.message));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const selectOrder = (order: OrderRecord) => {
    setSelected(order);
    setNewStatus(order.status);
    setAdminNotes(order.adminNotes || '');
    setPublicNote(order.publicNote || '');
    void adminFetchOrderHistory(order.id).then(setHistory).catch(() => setHistory([]));
  };

  const handleUpdateStatus = async () => {
    if (!selected) return;
    const token = await getIdToken();
    if (!token) return;
    try {
      const updated = await adminUpdateOrderStatus(
        token,
        selected.id,
        newStatus,
        adminNotes,
        publicNote
      );
      setSelected(updated);
      setFeedback('تم تحديث حالة الطلب بنجاح.');
      loadOrders();
      void adminFetchOrderHistory(selected.id).then(setHistory);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذر التحديث');
    }
  };

  const q = search.trim().toLowerCase();
  const visibleOrders = orders.filter((o) => {
    if (filter !== 'all' && o.status !== filter) return false;
    if (!q) return true;
    const hay = `${o.orderRef} ${o.customer.customerName} ${o.customer.phone} ${o.customer.city}`.toLowerCase();
    return hay.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-brand-brown">إدارة الطلبات</h1>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
            <input
              type="search"
              placeholder="بحث بالمرجع أو الاسم أو الهاتف..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-64 border border-brand-border bg-brand-canvas pe-3 ps-9 text-xs"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-10 border border-brand-border bg-brand-canvas px-3 text-sm"
          >
            <option value="all">جميع الحالات</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {feedback && <p className="text-xs text-brand-gold-accessible">{feedback}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-x-auto border border-brand-border bg-brand-canvas lg:col-span-7">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-brand-border bg-brand-surface text-xs text-brand-taupe">
              <tr>
                <th className="p-3 text-start">المرجع</th>
                <th className="p-3 text-start">العميل</th>
                <th className="p-3 text-start">الإجمالي</th>
                <th className="p-3 text-start">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {visibleOrders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => selectOrder(o)}
                  className={`cursor-pointer hover:bg-brand-surface/60 ${
                    selected?.id === o.id ? 'bg-brand-surface' : ''
                  }`}
                >
                  <td className="p-3 font-mono text-xs">{o.orderRef}</td>
                  <td className="p-3">{o.customer.customerName}</td>
                  <td className="p-3">{o.total ?? 'غير مسعر'}</td>
                  <td className="p-3 text-xs">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-brand-border bg-brand-surface p-5 lg:col-span-5">
          {!selected ? (
            <p className="text-sm text-brand-taupe">اختر طلبًا لعرض تفاصيله وتحديث حالته.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <div>
                  <p className="font-mono text-sm font-semibold">{selected.orderRef}</p>
                  <p className="text-xs text-brand-taupe">{selected.customer.customerName} — {selected.customer.phone}</p>
                </div>
                <a
                  href={buildWhatsAppUrl(
                    selected.customer.whatsappPhone || selected.customer.phone,
                    `مرحبًا ${selected.customer.customerName}، بخصوص طلبك رقم ${selected.orderRef} من MR PROTEIN:`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="whatsapp" className="text-xs">
                    <MessageCircle className="h-4 w-4" />
                    واتساب العميل
                  </Button>
                </a>
              </div>

              <div className="text-xs text-brand-brown">
                <p><strong>العنوان:</strong> {selected.customer.governorate} - {selected.customer.city} - {selected.customer.fullAddress}</p>
                <ul className="mt-2 list-disc space-y-1 ps-4">
                  {selected.items.map((item) => (
                    <li key={item.productId}>
                      {item.name.ar} × {item.quantity}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 border-t border-brand-border pt-3">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                  className="h-10 w-full border border-brand-border bg-brand-canvas px-3 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  placeholder="ملاحظة داخلية للإدارة"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="h-10 w-full border border-brand-border bg-brand-canvas px-3 text-xs"
                />
                <input
                  placeholder="ملاحظة عامة تظهر للعميل في التتبع"
                  value={publicNote}
                  onChange={(e) => setPublicNote(e.target.value)}
                  className="h-10 w-full border border-brand-border bg-brand-canvas px-3 text-xs"
                />
                <Button variant="primary" fullWidth onClick={handleUpdateStatus}>
                  تحديث الحالة
                </Button>
              </div>

              {history.length > 0 && (
                <div className="border-t border-brand-border pt-3">
                  <p className="mb-2 text-xs font-semibold">سجل التغييرات</p>
                  <ul className="space-y-1 text-[11px] text-brand-taupe">
                    {history.map((h) => (
                      <li key={h.id}>
                        {h.toStatus} — {h.changedBy} ({new Date(h.changedAt).toLocaleString('ar-EG')})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
