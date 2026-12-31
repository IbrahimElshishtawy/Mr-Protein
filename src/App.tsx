import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { BagProvider } from '@/contexts/BagContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SiteSettingsProvider } from '@/contexts/SiteSettingsContext';
import { Layout } from '@/components/layout/Layout';
import { AdminRoute } from '@/components/admin/AdminRoute';
import { HomePage } from '@/pages/HomePage';
import { CollectionsPage } from '@/pages/CollectionsPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { OffersBundlesPage } from '@/pages/OffersBundlesPage';
import { JournalPage } from '@/pages/JournalPage';
import { ArticleDetailPage } from '@/pages/ArticleDetailPage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { BagPage } from '@/pages/BagPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderTrackingPage } from '@/pages/OrderTrackingPage';
import { LegalPage } from '@/pages/LegalPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const AdminLayout = lazy(() =>
  import('@/pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminCollectionsPage = lazy(() =>
  import('@/pages/admin/AdminCollectionsPage').then((m) => ({ default: m.AdminCollectionsPage }))
);
const AdminBundlesPage = lazy(() =>
  import('@/pages/admin/AdminBundlesPage').then((m) => ({ default: m.AdminBundlesPage }))
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminMediaPage = lazy(() =>
  import('@/pages/admin/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage }))
);
const AdminContentPage = lazy(() =>
  import('@/pages/admin/AdminContentPage').then((m) => ({ default: m.AdminContentPage }))
);
const AdminPromotionsPage = lazy(() =>
  import('@/pages/admin/AdminPromotionsPage').then((m) => ({ default: m.AdminPromotionsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminSupportPage = lazy(() =>
  import('@/pages/admin/AdminSupportPage').then((m) => ({ default: m.AdminSupportPage }))
);

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SiteSettingsProvider>
          <BagProvider>
            <BrowserRouter>
              <Suspense
                fallback={
                  <div className="flex min-h-screen items-center justify-center bg-brand-canvas text-sm text-brand-taupe">
                    MR PROTEIN...
                  </div>
                }
              >
                <Routes>
                  {/* Admin Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route element={<AdminRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route path="dashboard" element={<AdminDashboardPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                      <Route path="collections" element={<AdminCollectionsPage />} />
                      <Route path="bundles" element={<AdminBundlesPage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="customers" element={<AdminCustomersPage />} />
                      <Route path="media" element={<AdminMediaPage />} />
                      <Route path="content" element={<AdminContentPage />} />
                      <Route path="promotions" element={<AdminPromotionsPage />} />
                      <Route path="support" element={<AdminSupportPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>
                  </Route>

                  {/* Storefront Routes */}
                  <Route
                    path="*"
                    element={
                      <Layout>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/collections" element={<CollectionsPage />} />
                          <Route path="/products/:slug" element={<ProductDetailPage />} />
                          <Route path="/offers" element={<OffersBundlesPage />} />
                          <Route path="/journal" element={<JournalPage />} />
                          <Route path="/journal/:slug" element={<ArticleDetailPage />} />
                          <Route path="/about" element={<AboutPage />} />
                          <Route path="/contact" element={<ContactPage />} />
                          <Route path="/bag" element={<BagPage />} />
                          <Route path="/checkout" element={<CheckoutPage />} />
                          <Route path="/track-order" element={<OrderTrackingPage />} />
                          <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
                          <Route path="/terms" element={<LegalPage type="terms" />} />
                          <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                      </Layout>
                    }
                  />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </BagProvider>
        </SiteSettingsProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
export default App;
