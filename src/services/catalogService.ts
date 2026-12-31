import { collection, getDocs, doc, getDoc, query, where, orderBy } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_ARTICLES,
  INITIAL_BUNDLES,
  INITIAL_CATEGORIES,
  INITIAL_COLLECTIONS,
  INITIAL_PRODUCTS,
} from '@/data/catalogDraft';
import type {
  Article,
  Bundle,
  Category,
  Collection,
  Product,
  Promotion,
  SiteSettings,
  Testimonial,
} from '@/types';

async function safeGetCollection<T>(name: string, onlyPublished = true): Promise<T[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const ref = collection(db, name);
    const q = onlyPublished ? query(ref, where('published', '==', true)) : ref;
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch {
    return [];
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const remote = await safeGetCollection<Product>('products', true);
  return remote.length > 0 ? remote : INITIAL_PRODUCTS;
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (isFirebaseConfigured && db) {
    try {
      const q = query(
        collection(db, 'products'),
        where('slug', '==', slug),
        where('published', '==', true)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...(d.data() as Record<string, unknown>) } as Product;
      }
    } catch {
      // Fallback to draft
    }
  }
  return INITIAL_PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export async function fetchCategories(): Promise<Category[]> {
  if (isFirebaseConfigured && db) {
    try {
      const q = query(
        collection(db, 'categories'),
        where('published', '==', true),
        orderBy('order', 'asc')
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Category);
      }
    } catch {
      // Fallback
    }
  }
  return INITIAL_CATEGORIES;
}

export async function fetchCollections(): Promise<Collection[]> {
  const remote = await safeGetCollection<Collection>('collections', true);
  return remote.length > 0 ? remote : INITIAL_COLLECTIONS;
}

export async function fetchBundles(): Promise<Bundle[]> {
  const remote = await safeGetCollection<Bundle>('bundles', true);
  return remote.length > 0 ? remote : INITIAL_BUNDLES;
}

export async function fetchArticles(): Promise<Article[]> {
  const remote = await safeGetCollection<Article>('articles', true);
  return remote.length > 0 ? remote : INITIAL_ARTICLES;
}

export async function fetchTestimonials(): Promise<Testimonial[]> {
  return safeGetCollection<Testimonial>('testimonials', true);
}

export async function fetchActivePromotions(): Promise<Promotion[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const q = query(collection(db, 'promotions'), where('active', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as Promotion);
  } catch {
    return [];
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'siteSettings', 'main'));
      if (snap.exists()) {
        return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
      }
    } catch {
      // Fallback
    }
  }
  return DEFAULT_SITE_SETTINGS;
}
