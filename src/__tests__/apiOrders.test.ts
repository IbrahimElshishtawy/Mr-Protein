import { beforeEach, describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import createOrderHandler from '../../api/orders/create';
import trackOrderHandler from '../../api/orders/track';
import updateStatusHandler from '../../api/admin/orders/update-status';
import {
  resetRateLimitForTests,
  setAdminAuthVerifierForTests,
  setAdminDbForTests,
} from '../../api/_lib/firebaseAdmin';

type DocMap = Map<string, Record<string, unknown>>;

function createMockFirestore(initial?: Record<string, Record<string, Record<string, unknown>>>) {
  const collections = new Map<string, DocMap>();
  const getCol = (name: string) => {
    let col = collections.get(name);
    if (!col) {
      col = new Map();
      collections.set(name, col);
    }
    return col;
  };

  if (initial) {
    for (const [colName, docs] of Object.entries(initial)) {
      const col = getCol(colName);
      for (const [docId, data] of Object.entries(docs)) {
        col.set(docId, { ...data });
      }
    }
  }

  let autoId = 1;
  const makeRef = (colName: string, id: string) => ({
    id,
    path: `${colName}/${id}`,
    get: async () => {
      const data = getCol(colName).get(id);
      return {
        id,
        exists: Boolean(data),
        data: () => (data ? { ...data } : undefined),
      };
    },
  });

  return {
    collection: (colName: string) => ({
      doc: (id?: string) => makeRef(colName, id || `auto_${autoId++}`),
      where: (field: string, _op: string, value: unknown) => ({
        limit: (n: number) => ({
          get: async () => {
            const matches = Array.from(getCol(colName).entries())
              .filter(([, data]) => data[field] === value)
              .slice(0, n)
              .map(([id, data]) => ({ id, data: () => ({ ...data }) }));
            return { empty: matches.length === 0, docs: matches };
          },
        }),
      }),
    }),
    runTransaction: async <T,>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const staged: Array<() => void> = [];
      const tx = {
        get: async (ref: { path: string; id: string }) => {
          const [colName, docId] = ref.path.split('/');
          const data = getCol(colName).get(docId);
          return {
            id: docId,
            exists: Boolean(data),
            data: () => (data ? { ...data } : undefined),
          };
        },
        set: (ref: { path: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
          staged.push(() => {
            const [colName, docId] = ref.path.split('/');
            const prev = opts?.merge ? getCol(colName).get(docId) || {} : {};
            getCol(colName).set(docId, { ...prev, ...data });
          });
        },
        update: (ref: { path: string }, data: Record<string, unknown>) => {
          staged.push(() => {
            const [colName, docId] = ref.path.split('/');
            const prev = getCol(colName).get(docId) || {};
            getCol(colName).set(docId, { ...prev, ...data });
          });
        },
      };
      const result = await fn(tx);
      for (const apply of staged) apply();
      return result;
    },
    _dump: (colName: string) => Array.from(getCol(colName).values()),
  };
}

function mockRes() {
  const res = {
    statusCode: 200,
    body: null as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res as unknown as VercelResponse & { statusCode: number; body: Record<string, unknown> };
}

function mockReq(method: string, body: unknown, headers: Record<string, string> = {}) {
  return {
    method,
    body,
    headers,
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as VercelRequest;
}

describe('Order API security & integrity', () => {
  let db: ReturnType<typeof createMockFirestore>;

  beforeEach(() => {
    resetRateLimitForTests();
    db = createMockFirestore({
      siteSettings: {
        main: { currency: 'EGP', deliveryFee: 50 },
      },
      products: {
        'prod-priced': {
          slug: 'prod-priced',
          sku: 'SKU-1',
          name: { ar: 'منتج مسعر', en: 'Priced Product' },
          packagingBrand: 'Melina Cosmetics',
          price: 400,
          availability: 'in_stock',
          published: true,
        },
        'prod-unpub': {
          slug: 'prod-unpub',
          sku: 'SKU-2',
          name: { ar: 'منتج مخفي', en: 'Unpublished' },
          packagingBrand: 'Melina Cosmetics',
          price: 300,
          availability: 'in_stock',
          published: false,
        },
        'prod-oos': {
          slug: 'prod-oos',
          sku: 'SKU-3',
          name: { ar: 'منتج نافد', en: 'Out of Stock' },
          packagingBrand: 'Butterfly',
          price: 300,
          availability: 'out_of_stock',
          published: true,
        },
      },
    });
    setAdminDbForTests(db as unknown as Parameters<typeof setAdminDbForTests>[0]);
    setAdminAuthVerifierForTests(null);
  });

  const validCustomer = {
    customerName: 'نورة أحمد',
    phone: '01012345678',
    governorate: 'القاهرة',
    city: 'مدينة نصر',
    fullAddress: 'شارع عباس العقاد 10',
  };

  it('recalculates prices strictly on server and ignores client totals', async () => {
    const req = mockReq('POST', {
      idempotencyKey: 'idem-key-123456',
      customer: validCustomer,
      items: [{ productId: 'prod-priced', quantity: 2, unitPrice: 1, total: 2 }],
    });
    const res = mockRes();
    await createOrderHandler(req, res);
    expect(res.statusCode).toBe(201);
    const order = res.body.order as Record<string, unknown>;
    expect(order.subtotal).toBe(800);
    expect(order.deliveryCost).toBe(50);
    expect(order.total).toBe(850);
    expect(order).not.toHaveProperty('idempotencyKey');
    expect(order).not.toHaveProperty('adminNotes');
  });

  it('rejects negative quantities, missing, unpublished, and out-of-stock products', async () => {
    const negRes = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-neg-123456',
        customer: validCustomer,
        items: [{ productId: 'prod-priced', quantity: -1 }],
      }),
      negRes
    );
    expect(negRes.statusCode).toBe(400);

    const missingRes = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-miss-123456',
        customer: validCustomer,
        items: [{ productId: 'non-existent', quantity: 1 }],
      }),
      missingRes
    );
    expect(missingRes.statusCode).toBe(400);

    const unpubRes = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-unpub-123456',
        customer: validCustomer,
        items: [{ productId: 'prod-unpub', quantity: 1 }],
      }),
      unpubRes
    );
    expect(unpubRes.statusCode).toBe(400);

    const oosRes = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-oos-123456',
        customer: validCustomer,
        items: [{ productId: 'prod-oos', quantity: 1 }],
      }),
      oosRes
    );
    expect(oosRes.statusCode).toBe(400);
  });

  it('enforces idempotency on duplicate submissions without creating duplicate orders', async () => {
    const payload = {
      idempotencyKey: 'idem-dup-123456',
      customer: validCustomer,
      items: [{ productId: 'prod-priced', quantity: 1 }],
    };
    const res1 = mockRes();
    await createOrderHandler(mockReq('POST', payload), res1);
    expect(res1.statusCode).toBe(201);

    const res2 = mockRes();
    await createOrderHandler(mockReq('POST', payload), res2);
    expect(res2.statusCode).toBe(200);
    expect(db._dump('orders')).toHaveLength(1);
  });

  it('rejects invalid phone numbers without minimum 8 digits', async () => {
    const res = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-phone-123456',
        customer: { ...validCustomer, phone: '--------' },
        items: [{ productId: 'prod-priced', quantity: 1 }],
      }),
      res
    );
    expect(res.statusCode).toBe(400);
  });

  it('enforces rate limiting after 10 requests per minute', async () => {
    for (let i = 0; i < 10; i += 1) {
      const res = mockRes();
      await createOrderHandler(
        mockReq('POST', { invalid: true }, { 'x-forwarded-for': '9.9.9.9' }),
        res
      );
      expect(res.statusCode).toBe(400);
    }
    const limited = mockRes();
    await createOrderHandler(
      mockReq('POST', { invalid: true }, { 'x-forwarded-for': '9.9.9.9' }),
      limited
    );
    expect(limited.statusCode).toBe(429);
  });

  it('blocks unauthorized order tracking and strips PII on authorized tracking', async () => {
    const createRes = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-track-123456',
        customer: validCustomer,
        items: [{ productId: 'prod-priced', quantity: 1 }],
      }),
      createRes
    );
    const createdOrder = createRes.body.order as { orderRef: string };

    const wrongPhoneRes = mockRes();
    await trackOrderHandler(
      mockReq('POST', { orderRef: createdOrder.orderRef, phone: '01099999999' }),
      wrongPhoneRes
    );
    expect(wrongPhoneRes.statusCode).toBe(404);

    const validTrackRes = mockRes();
    await trackOrderHandler(
      mockReq('POST', { orderRef: createdOrder.orderRef, phone: '01012345678' }),
      validTrackRes
    );
    expect(validTrackRes.statusCode).toBe(200);
    const tracked = validTrackRes.body.order as Record<string, unknown>;
    expect(tracked.orderRef).toBe(createdOrder.orderRef);
    expect(tracked).not.toHaveProperty('customer');
    expect(tracked).not.toHaveProperty('adminNotes');
  });

  it('blocks unauthorized status updates and records history for verified admin', async () => {
    const createRes = mockRes();
    await createOrderHandler(
      mockReq('POST', {
        idempotencyKey: 'idem-admin-123456',
        customer: validCustomer,
        items: [{ productId: 'prod-priced', quantity: 1 }],
      }),
      createRes
    );
    const createdOrder = createRes.body.order as { id: string };

    const unauthRes = mockRes();
    await updateStatusHandler(
      mockReq('POST', { orderId: createdOrder.id, status: 'confirmed' }),
      unauthRes
    );
    expect(unauthRes.statusCode).toBe(403);

    setAdminAuthVerifierForTests(async () => ({
      uid: 'admin-1',
      email: 'admin@mrprotein.test',
      admin: true,
    }) as never);

    const authRes = mockRes();
    await updateStatusHandler(
      mockReq(
        'POST',
        { orderId: createdOrder.id, status: 'confirmed', adminNotes: 'Confirmed via WA' },
        { authorization: 'Bearer valid-admin-token' }
      ),
      authRes
    );
    expect(authRes.statusCode).toBe(200);
    expect((authRes.body.order as Record<string, unknown>).status).toBe('confirmed');
    expect(db._dump('orderStatusHistory')).toHaveLength(2);
  });
});
