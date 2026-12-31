import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, isFirebaseConfigured, storage } from '@/lib/firebase';
import type {
  Article,
  Bundle,
  Category,
  Collection,
  CustomerSummary,
  OrderRecord,
  OrderStatus,
  OrderStatusHistoryEntry,
  Product,
  Promotion,
  SiteSettings,
  Testimonial,
} from '@/types';

function assertDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase غير مهيأ. يرجى ضبط متغيرات البيئة أولاً.');
  }
  return db;
}

export async function adminFetchAll<T>(collectionName: string, orderField?: string): Promise<T[]> {
  const firestore = assertDb();
  const base = collection(firestore, collectionName);
  const q = orderField ? query(base, orderBy(orderField, 'desc')) : base;
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
}

export async function adminSaveDoc<T extends Record<string, unknown>>(
  collectionName: string,
  id: string,
  data: T
): Promise<void> {
  const firestore = assertDb();
  await setDoc(doc(firestore, collectionName, id), {
    ...data,
    updatedAt: new Date().toISOString(),
  }, { merge: true });
}

export async function adminDeleteDoc(collectionName: string, id: string): Promise<void> {
  const firestore = assertDb();
  await deleteDoc(doc(firestore, collectionName, id));
}

export async function adminUpdateProduct(id: string, data: Partial<Product>): Promise<void> {
  const firestore = assertDb();
  await updateDoc(doc(firestore, 'products', id), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}

export async function adminSaveSettings(settings: SiteSettings): Promise<void> {
  const firestore = assertDb();
  await setDoc(doc(firestore, 'siteSettings', 'main'), settings, { merge: true });
}

export async function adminUploadImage(file: File, folder: string): Promise<string> {
  if (!isFirebaseConfigured || !storage) {
    throw new Error('Firebase Storage غير مهيأ.');
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `${folder}/${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function adminUpdateOrderStatus(
  idToken: string,
  orderId: string,
  status: OrderStatus,
  adminNotes?: string,
  publicNote?: string
): Promise<OrderRecord> {
  const res = await fetch('/api/admin/orders/update-status', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ orderId, status, adminNotes, publicNote }),
  });

  const data = (await res.json()) as { order?: OrderRecord; error?: string };
  if (!res.ok || !data.order) {
    throw new Error(data.error || 'تعذر تحديث حالة الطلب');
  }
  return data.order;
}

export async function adminFetchOrderHistory(orderId: string): Promise<OrderStatusHistoryEntry[]> {
  const firestore = assertDb();
  const q = query(
    collection(firestore, 'orderStatusHistory'),
    where('orderId', '==', orderId),
    orderBy('changedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as OrderStatusHistoryEntry);
}

export type AdminEntityTypes = {
  Product: Product;
  Category: Category;
  Collection: Collection;
  Bundle: Bundle;
  OrderRecord: OrderRecord;
  CustomerSummary: CustomerSummary;
  Article: Article;
  Testimonial: Testimonial;
  Promotion: Promotion;
};
