import type { AvailabilityStatus } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

const STATUS_STYLES: Record<AvailabilityStatus, string> = {
  in_stock: 'bg-brand-success/10 text-brand-success border-brand-success/30',
  low_stock: 'bg-brand-warning/10 text-brand-warning border-brand-warning/30',
  out_of_stock: 'bg-brand-error/10 text-brand-error border-brand-error/30',
  pre_order: 'bg-brand-blush text-brand-brown border-brand-gold/40',
  unknown: 'bg-brand-surface text-brand-taupe border-brand-border',
};

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {t.availability[status]}
    </span>
  );
}
