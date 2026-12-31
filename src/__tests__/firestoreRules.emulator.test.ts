import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const hasEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

describe.skipIf(!hasEmulator)('Firestore Security Rules (Real Firebase Emulator)', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    const [host, portStr] = process.env.FIRESTORE_EMULATOR_HOST!.split(':');
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-mr-protein',
      firestore: {
        host,
        port: Number(portStr),
        rules: fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8'),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'supportConversations', 'conv-g1'), {
        visitorUid: 'guest-1',
        status: 'new',
      });
      await setDoc(doc(db, 'supportConversations', 'conv-g1', 'messages', 'm1'), {
        senderUid: 'guest-1',
        senderRole: 'guest',
        text: 'مرحبا',
      });
      await setDoc(doc(db, 'supportConversations', 'conv-g1', 'internalNotes', 'n1'), {
        authorUid: 'admin-1',
        text: 'Private admin note',
      });
      await setDoc(doc(db, 'products', 'p-unpub'), {
        published: false,
        name: { ar: 'مخفي', en: 'Hidden' },
      });
      await setDoc(doc(db, 'orders', 'ord-1'), {
        orderRef: 'MRP-20261231-0001',
      });
      await setDoc(doc(db, 'chatBlockedVisitors', 'guest-1'), {
        blocked: true,
      });
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('allows guest to read own conversation and messages, denies cross-guest reads', async () => {
    const g1Db = testEnv.authenticatedContext('guest-1').firestore();
    const g2Db = testEnv.authenticatedContext('guest-2').firestore();

    await assertSucceeds(getDoc(doc(g1Db, 'supportConversations', 'conv-g1')));
    await assertSucceeds(getDoc(doc(g1Db, 'supportConversations', 'conv-g1', 'messages', 'm1')));

    await assertFails(getDoc(doc(g2Db, 'supportConversations', 'conv-g1')));
    await assertFails(getDoc(doc(g2Db, 'supportConversations', 'conv-g1', 'messages', 'm1')));
  });

  it('denies guest direct writes to conversations, messages, internalNotes, and blocked list', async () => {
    const g1Db = testEnv.authenticatedContext('guest-1').firestore();

    await assertFails(
      setDoc(doc(g1Db, 'supportConversations', 'conv-g1'), { status: 'closed' }, { merge: true })
    );
    await assertFails(
      setDoc(doc(g1Db, 'supportConversations', 'conv-g1', 'messages', 'm2'), {
        senderRole: 'admin',
        text: 'Spoofed',
      })
    );
    await assertFails(getDoc(doc(g1Db, 'supportConversations', 'conv-g1', 'internalNotes', 'n1')));
    await assertFails(getDoc(doc(g1Db, 'chatBlockedVisitors', 'guest-1')));
    await assertFails(getDoc(doc(g1Db, 'orders', 'ord-1')));
  });

  it('denies unauthenticated access to private conversations and unpublished products', async () => {
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauthDb, 'supportConversations', 'conv-g1')));
    await assertFails(getDoc(doc(unauthDb, 'products', 'p-unpub')));
  });

  it('allows admin with custom claim admin:true to read conversations, notes, and orders', async () => {
    const adminDb = testEnv.authenticatedContext('admin-1', { admin: true }).firestore();
    await assertSucceeds(getDoc(doc(adminDb, 'supportConversations', 'conv-g1')));
    await assertSucceeds(getDoc(doc(adminDb, 'supportConversations', 'conv-g1', 'messages', 'm1')));
    await assertSucceeds(getDoc(doc(adminDb, 'supportConversations', 'conv-g1', 'internalNotes', 'n1')));
    await assertSucceeds(getDoc(doc(adminDb, 'orders', 'ord-1')));
  });
});
