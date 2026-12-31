import type { Language, OrderRecord, Product } from '@/types';

export function sanitizeWhatsAppNumber(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = sanitizeWhatsAppNumber(phone);
  const encoded = encodeURIComponent(message);
  if (!cleanPhone) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

export function buildProductInquiryMessage(
  product: Pick<Product, 'name' | 'sku' | 'slug' | 'packagingBrand'>,
  lang: Language,
  productUrl: string,
  customQuestion?: string
): string {
  if (lang === 'en') {
    return [
      'Hello MR PROTEIN team,',
      'I have an inquiry about the following product:',
      `• Product: ${product.name.en} (${product.packagingBrand})`,
      `• Code (SKU): ${product.sku}`,
      `• Link: ${productUrl}`,
      customQuestion ? `• My question: ${customQuestion}` : '• My question: ',
    ].join('\n');
  }

  return [
    'مرحبًا فريق MR PROTEIN،',
    'لدي استفسار بخصوص المنتج التالي:',
    `• المنتج: ${product.name.ar} (${product.packagingBrand})`,
    `• رمز المنتج (SKU): ${product.sku}`,
    `• الرابط: ${productUrl}`,
    customQuestion ? `• سؤالي: ${customQuestion}` : '• سؤالي هو: ',
  ].join('\n');
}

export function buildOrderHandoffMessage(order: OrderRecord, lang: Language): string {
  const itemsText = order.items
    .map((item, idx) => {
      const name = lang === 'en' ? item.name.en : item.name.ar;
      const pricePart =
        item.lineTotal !== null
          ? `${item.lineTotal} ${order.currency}`
          : lang === 'en'
            ? 'Price upon confirmation'
            : 'السعر عند التأكيد';
      return `${idx + 1}. ${name} (${item.sku}) × ${item.quantity} — ${pricePart}`;
    })
    .join('\n');

  const totalText =
    order.total !== null
      ? `${order.total} ${order.currency}`
      : lang === 'en'
        ? 'To be confirmed'
        : 'يُؤكد عبر واتساب';

  if (lang === 'en') {
    return [
      'Hello MR PROTEIN team,',
      'I would like to confirm my order:',
      `• Order Reference: ${order.orderRef}`,
      `• Name: ${order.customer.customerName}`,
      `• Phone: ${order.customer.phone}`,
      `• Governorate / City: ${order.customer.governorate} - ${order.customer.city}`,
      `• Address: ${order.customer.fullAddress}`,
      '',
      'Items:',
      itemsText,
      '',
      `• Total: ${totalText}`,
      order.customer.orderNotes ? `• Notes: ${order.customer.orderNotes}` : '',
      '',
      'Awaiting your confirmation.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    'مرحبًا فريق MR PROTEIN،',
    'أود تأكيد الطلب التالي:',
    `• رقم الطلب: ${order.orderRef}`,
    `• الاسم: ${order.customer.customerName}`,
    `• الهاتف: ${order.customer.phone}`,
    `• المحافظة / المدينة: ${order.customer.governorate} - ${order.customer.city}`,
    `• العنوان: ${order.customer.fullAddress}`,
    '',
    'المنتجات:',
    itemsText,
    '',
    `• الإجمالي: ${totalText}`,
    order.customer.orderNotes ? `• ملاحظات: ${order.customer.orderNotes}` : '',
    '',
    'بانتظار تأكيدكم.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildGeneralConsultationMessage(lang: Language): string {
  return lang === 'en'
    ? 'Hello MR PROTEIN team, I would like a consultation to choose the right haircare routine.'
    : 'مرحبًا فريق MR PROTEIN، أرغب في استشارة لاختيار روتين العناية بالشعر المناسب لي.';
}
