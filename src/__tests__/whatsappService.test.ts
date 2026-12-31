import { describe, expect, it } from 'vitest';
import {
  buildOrderHandoffMessage,
  buildProductInquiryMessage,
  buildWhatsAppUrl,
} from '@/services/whatsappService';
import type { OrderRecord } from '@/types';

describe('whatsappService', () => {
  it('builds a prefilled product inquiry message with SKU and URL', () => {
    const msg = buildProductInquiryMessage(
      {
        name: { ar: 'سيراميد ميلينا', en: 'Melina Ceramide' },
        sku: 'MEL-CRM-1000',
        slug: 'melina-ceramide',
        packagingBrand: 'Melina Cosmetics',
      },
      'ar',
      'https://mr-protein.vercel.app/products/melina-ceramide'
    );
    expect(msg).toContain('MEL-CRM-1000');
    expect(msg).toContain('https://mr-protein.vercel.app/products/melina-ceramide');
  });

  it('builds a structured order handoff message containing orderRef and items', () => {
    const order: OrderRecord = {
      id: 'ord_1',
      orderRef: 'MRP-20261231-0009',
      customer: {
        customerName: 'سارة علي',
        phone: '+201012345678',
        governorate: 'الجيزة',
        city: 'الدقي',
        fullAddress: 'شارع التحرير 15',
      },
      items: [
        {
          productId: 'melina-ceramide',
          slug: 'melina-ceramide',
          sku: 'MEL-CRM-1000',
          name: { ar: 'سيراميد ميلينا', en: 'Melina Ceramide' },
          packagingBrand: 'Melina Cosmetics',
          quantity: 2,
          unitPrice: null,
          lineTotal: null,
        },
      ],
      subtotal: null,
      deliveryCost: null,
      total: null,
      hasUnpricedItems: true,
      currency: 'EGP',
      status: 'pending',
      createdAt: '2026-12-31T12:00:00Z',
      updatedAt: '2026-12-31T12:00:00Z',
    };

    const msg = buildOrderHandoffMessage(order, 'ar');
    expect(msg).toContain('MRP-20261231-0009');
    expect(msg).toContain('MEL-CRM-1000');
    expect(msg).toContain('سارة علي');

    const url = buildWhatsAppUrl('+20 100 000 0000', msg);
    expect(url.startsWith('https://wa.me/201000000000?text=')).toBe(true);
  });
});
