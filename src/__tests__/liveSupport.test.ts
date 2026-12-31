import { beforeEach, describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import createConvHandler from '../../api/support/conversations/create';
import sendMsgHandler from '../../api/support/messages/send';
import listConvHandler from '../../api/support/conversations/list';
import markReadHandler from '../../api/support/conversations/mark-read';
import updateStatusHandler from '../../api/support/conversations/update-status';
import blockHandler from '../../api/support/conversations/block';
import notesHandler from '../../api/support/conversations/notes';
import availabilityHandler from '../../api/support/availability';
import { setAdminDbForTests } from '../../api/_lib/firebaseAdmin';
import {
  setAppCheckVerifierForTests,
  setSupportAuthVerifierForTests,
  setTurnstileVerifierForTests,
} from '../../api/_lib/supportAuth';

type DocMap = Map<string, Record<string, unknown>>;

function createMockFirestore() {
  const collections = new Map<string, DocMap>();
  const getCol = (name: string) => {
    let col = collections.get(name);
    if (!col) {
      col = new Map();
      collections.set(name, col);
    }
    return col;
  };
  let autoId = 1;
  const makeDocRef = (colPath: string, docId?: string) => {
    const id = docId || `doc_${autoId++}`;
    const fullPath = `${colPath}/${id}`;
    return {
      id,
      path: fullPath,
      collection: (sub: string) => makeCollectionRef(`${fullPath}/${sub}`),
      get: async () => {
        const data = getCol(colPath).get(id);
        return { id, exists: Boolean(data), data: () => (data ? { ...data } : undefined) };
      },
      set: async (data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        const prev = opts?.merge ? getCol(colPath).get(id) || {} : {};
        getCol(colPath).set(id, { ...prev, ...data });
      },
      update: async (data: Record<string, unknown>) => {
        const prev = getCol(colPath).get(id) || {};
        getCol(colPath).set(id, { ...prev, ...data });
      },
    };
  };

  const makeCollectionRef = (colPath: string) => {
    const buildQuery = (filters: Array<{ field: string; val: unknown }> = []) => ({
      where: (field: string, _op: string, val: unknown) =>
        buildQuery([...filters, { field, val }]),
      orderBy: () => buildQuery(filters),
      limit: () => buildQuery(filters),
      get: async () => {
        const docs = Array.from(getCol(colPath).entries())
          .filter(([, d]) => filters.every((f) => d[f.field] === f.val))
          .map(([id, d]) => ({ id, data: () => ({ ...d }) }));
        return { empty: docs.length === 0, docs };
      },
    });
    return {
      doc: (id?: string) => makeDocRef(colPath, id),
      where: (field: string, _op: string, val: unknown) => buildQuery([{ field, val }]),
      orderBy: () => buildQuery([]),
      limit: () => buildQuery([]),
    };
  };

  let txQueue = Promise.resolve();

  return {
    collection: (name: string) => makeCollectionRef(name),
    runTransaction: <T,>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const run = txQueue.then(async () => {
        const staged: Array<() => void> = [];
        const tx = {
          get: async (ref: { path: string; id: string }) => {
            const parts = ref.path.split('/');
            const id = parts.pop()!;
            const colPath = parts.join('/');
            const data = getCol(colPath).get(id);
            return { id, exists: Boolean(data), data: () => (data ? { ...data } : undefined) };
          },
          set: (ref: { path: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
            staged.push(() => {
              const parts = ref.path.split('/');
              const id = parts.pop()!;
              const colPath = parts.join('/');
              const prev = opts?.merge ? getCol(colPath).get(id) || {} : {};
              getCol(colPath).set(id, { ...prev, ...data });
            });
          },
          update: (ref: { path: string }, data: Record<string, unknown>) => {
            staged.push(() => {
              const parts = ref.path.split('/');
              const id = parts.pop()!;
              const colPath = parts.join('/');
              const prev = getCol(colPath).get(id) || {};
              getCol(colPath).set(id, { ...prev, ...data });
            });
          },
        };
        const out = await fn(tx);
        for (const apply of staged) apply();
        return out;
      });
      txQueue = run.then(
        () => undefined,
        () => undefined
      );
      return run;
    },
    _dump: (colPath: string) => Array.from(getCol(colPath).values()),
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

function mockReq(
  method: string,
  body: unknown,
  headers: Record<string, string> = {},
  query: Record<string, string> = {}
) {
  return {
    method,
    body,
    headers,
    query,
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as VercelRequest;
}

describe('Live Support & Human Verification Security Suite', () => {
  let db: ReturnType<typeof createMockFirestore>;

  beforeEach(() => {
    delete process.env.TURNSTILE_HOSTNAMES;
    db = createMockFirestore();
    setAdminDbForTests(db as unknown as Parameters<typeof setAdminDbForTests>[0]);
    setAppCheckVerifierForTests(async (t) => t === 'valid-appcheck');
    setSupportAuthVerifierForTests(async (t) => {
      if (t === 'guest-1') return { uid: 'guest_uid_1', isAdmin: false, isAnonymous: true };
      if (t === 'guest-2') return { uid: 'guest_uid_2', isAdmin: false, isAnonymous: true };
      if (t === 'admin-1') return { uid: 'admin_uid_1', isAdmin: true, isAnonymous: false, email: 'prosetup203@gmail.com' };
      return null;
    });
    setTurnstileVerifierForTests(async (token) => {
      if (token === 'valid-ts-1' || token === 'valid-ts-2') {
        return { success: true, action: 'support_start', challenge_ts: new Date().toISOString() };
      }
      if (token === 'expired-ts') {
        return {
          success: true,
          action: 'support_start',
          challenge_ts: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
        };
      }
      return { success: false, 'error-codes': ['invalid-input-response'] };
    });
  });

  const guest1Headers = {
    authorization: 'Bearer guest-1',
    'x-firebase-appcheck': 'valid-appcheck',
  };
  const guest2Headers = {
    authorization: 'Bearer guest-2',
    'x-firebase-appcheck': 'valid-appcheck',
  };
  const adminHeaders = {
    authorization: 'Bearer admin-1',
    'x-firebase-appcheck': 'valid-appcheck',
  };

  it('rejects missing or invalid App Check token', async () => {
    const missingRes = mockRes();
    await createConvHandler(
      mockReq('POST', {}, { authorization: 'Bearer guest-1' }),
      missingRes
    );
    expect(missingRes.statusCode).toBe(403);

    const invalidRes = mockRes();
    await createConvHandler(
      mockReq('POST', {}, { authorization: 'Bearer guest-1', 'x-firebase-appcheck': 'bad' }),
      invalidRes
    );
    expect(invalidRes.statusCode).toBe(403);
  });

  it('rejects unauthenticated guest requests', async () => {
    const res = mockRes();
    await createConvHandler(
      mockReq('POST', {}, { 'x-firebase-appcheck': 'valid-appcheck' }),
      res
    );
    expect(res.statusCode).toBe(401);
  });

  it('rejects invalid, expired, and reused Turnstile tokens', async () => {
    const invalidRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'bad-ts', category: 'product_inquiry', initialMessage: 'مرحبا' },
        guest1Headers
      ),
      invalidRes
    );
    expect(invalidRes.statusCode).toBe(403);

    const expiredRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'expired-ts', category: 'product_inquiry', initialMessage: 'Hello' },
        guest1Headers
      ),
      expiredRes
    );
    expect(expiredRes.statusCode).toBe(403);

    const okRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'valid-ts-1', category: 'product_inquiry', initialMessage: 'أهلاً، أستفسر عن السيروم' },
        guest1Headers
      ),
      okRes
    );
    expect(okRes.statusCode).toBe(201);

    // Reused token must be rejected
    const reusedRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'valid-ts-1', category: 'other', initialMessage: 'Retry' },
        guest1Headers
      ),
      reusedRes
    );
    expect(reusedRes.statusCode).toBe(403);
  });

  it('isolates guest conversations and blocks cross-visitor reads and writes', async () => {
    const createRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'valid-ts-1', category: 'order_followup', initialMessage: 'متابعة طلب' },
        guest1Headers
      ),
      createRes
    );
    const convId = (createRes.body.conversation as { id: string }).id;

    // Guest 2 cannot list Guest 1's conversation
    const listRes = mockRes();
    await listConvHandler(mockReq('GET', {}, guest2Headers), listRes);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.conversations).toHaveLength(0);

    // Guest 2 cannot send a message to Guest 1's conversation
    const writeRes = mockRes();
    await sendMsgHandler(
      mockReq('POST', { conversationId: convId, text: 'Intrusion' }, guest2Headers),
      writeRes
    );
    expect(writeRes.statusCode).toBe(403);
  });

  it('blocks unauthorized admin actions from guest sessions', async () => {
    const createRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'valid-ts-1', category: 'complaint', initialMessage: 'ملاحظة' },
        guest1Headers
      ),
      createRes
    );
    const convId = (createRes.body.conversation as { id: string }).id;

    for (const [handler, body] of [
      [updateStatusHandler, { conversationId: convId, status: 'resolved' }],
      [blockHandler, { conversationId: convId, blocked: true }],
      [notesHandler, { conversationId: convId, text: 'Secret note' }],
      [availabilityHandler, { isOnline: true }],
    ] as const) {
      const res = mockRes();
      await handler(mockReq('POST', body, guest1Headers), res);
      expect(res.statusCode).toBe(403);
    }
  });

  it('supports deduplication, cooldown/rate limits, admin replies, status transitions, and visitor blocking', async () => {
    const createRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'valid-ts-1', category: 'delivery_inquiry', initialMessage: 'متى التوصيل؟' },
        guest1Headers
      ),
      createRes
    );
    const convId = (createRes.body.conversation as { id: string }).id;

    // First message succeeds (201), immediate second message triggers cooldown (429)
    const firstMsgRes = mockRes();
    await sendMsgHandler(
      mockReq('POST', { conversationId: convId, text: 'رسالة أولى', clientMessageId: 'msg-0001' }, guest1Headers),
      firstMsgRes
    );
    expect(firstMsgRes.statusCode).toBe(201);

    const cooldownRes = mockRes();
    await sendMsgHandler(
      mockReq('POST', { conversationId: convId, text: 'رسالة سريعة', clientMessageId: 'msg-0002' }, guest1Headers),
      cooldownRes
    );
    expect(cooldownRes.statusCode).toBe(429);

    // Admin replies in Arabic & English, marks read, updates status, and toggles availability
    const availRes = mockRes();
    await availabilityHandler(mockReq('POST', { isOnline: true }, adminHeaders), availRes);
    expect(availRes.statusCode).toBe(200);
    expect(availRes.body.onlineAdminCount).toBe(1);

    const adminReplyRes = mockRes();
    await sendMsgHandler(
      mockReq('POST', { conversationId: convId, text: 'التوصيل خلال 48 ساعة / Delivery in 48h', clientMessageId: 'adm-1' }, adminHeaders),
      adminReplyRes
    );
    expect(adminReplyRes.statusCode).toBe(201);

    // Duplicate clientMessageId returns 200 without duplicating message
    const dupAdminRes = mockRes();
    await sendMsgHandler(
      mockReq('POST', { conversationId: convId, text: 'التوصيل خلال 48 ساعة / Delivery in 48h', clientMessageId: 'adm-1' }, adminHeaders),
      dupAdminRes
    );
    expect(dupAdminRes.statusCode).toBe(200);
    expect(db._dump(`supportConversations/${convId}/messages`)).toHaveLength(3);

    const markRes = mockRes();
    await markReadHandler(mockReq('POST', { conversationId: convId }, adminHeaders), markRes);
    expect(markRes.statusCode).toBe(200);

    const statusRes = mockRes();
    await updateStatusHandler(mockReq('POST', { conversationId: convId, status: 'resolved' }, adminHeaders), statusRes);
    expect(statusRes.statusCode).toBe(200);

    // Blocking visitor prevents creating new conversations
    const blockRes = mockRes();
    await blockHandler(mockReq('POST', { conversationId: convId, blocked: true }, adminHeaders), blockRes);
    expect(blockRes.statusCode).toBe(200);

    const blockedCreateRes = mockRes();
    await createConvHandler(
      mockReq(
        'POST',
        { turnstileToken: 'valid-ts-2', category: 'other', initialMessage: 'Blocked?' },
        guest1Headers
      ),
      blockedCreateRes
    );
    expect(blockedCreateRes.statusCode).toBe(403);
  });

  it('rejects Turnstile wrong hostname, wrong action, network error, and concurrent token reuse', async () => {
    process.env.TURNSTILE_HOSTNAMES = 'mr-protein.vercel.app';
    setTurnstileVerifierForTests(async (token) => {
      if (token === 'wrong-host') {
        return { success: true, action: 'support_start', hostname: 'evil.com', challenge_ts: new Date().toISOString() };
      }
      if (token === 'wrong-action') {
        return { success: true, action: 'other_action', hostname: 'mr-protein.vercel.app', challenge_ts: new Date().toISOString() };
      }
      if (token === 'net-fail') {
        throw new Error('Network timeout');
      }
      return { success: true, action: 'support_start', hostname: 'mr-protein.vercel.app', challenge_ts: new Date().toISOString() };
    });

    for (const token of ['wrong-host', 'wrong-action', 'net-fail']) {
      const res = mockRes();
      await createConvHandler(
        mockReq('POST', { turnstileToken: token, category: 'other', initialMessage: 'Test' }, guest1Headers),
        res
      );
      expect(res.statusCode).toBe(403);
    }

    // Concurrent token reuse: only 1 of 2 simultaneous calls may succeed
    const [r1, r2] = await Promise.all([
      (async () => {
        const res = mockRes();
        await createConvHandler(
          mockReq('POST', { turnstileToken: 'race-ts-1', category: 'other', initialMessage: 'Race 1' }, guest1Headers),
          res
        );
        return res.statusCode;
      })(),
      (async () => {
        const res = mockRes();
        await createConvHandler(
          mockReq('POST', { turnstileToken: 'race-ts-1', category: 'other', initialMessage: 'Race 2' }, guest1Headers),
          res
        );
        return res.statusCode;
      })(),
    ]);
    expect([r1, r2].sort()).toEqual([201, 403]);
    delete process.env.TURNSTILE_HOSTNAMES;
  });

  it('rejects path-traversal clientMessageId and sets availability heartbeat', async () => {
    const createRes = mockRes();
    await createConvHandler(
      mockReq('POST', { turnstileToken: 'valid-ts-1', category: 'other', initialMessage: 'Hello' }, guest1Headers),
      createRes
    );
    const convId = (createRes.body.conversation as { id: string }).id;

    const badIdRes = mockRes();
    await sendMsgHandler(
      mockReq('POST', { conversationId: convId, text: 'Hi', clientMessageId: '../bad' }, guest1Headers),
      badIdRes
    );
    expect(badIdRes.statusCode).toBe(400);

    const availRes = mockRes();
    await availabilityHandler(mockReq('POST', { isOnline: true }, adminHeaders), availRes);
    expect(availRes.statusCode).toBe(200);
    expect(typeof availRes.body.lastOnlineHeartbeatAt).toBe('string');
  });
});
