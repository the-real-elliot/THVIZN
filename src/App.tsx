import React, { useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { UIProvider } from './context/UIContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { IntroLoader } from './components/IntroLoader';
import {
  AccountModal,
  PolicyModal,
  SearchModal,
  WishlistDrawer,
} from './components/Overlays';
import { SmoothScrollManager } from './components/motion/SmoothScrollManager';
import { CustomCursor } from './components/motion/CustomCursor';
import { PageTransition } from './components/motion/RevealMotion';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { AboutPage } from './pages/AboutPage';
import { AdminLayout } from './admin/components/AdminLayout';
import { AdminDashboardPage } from './admin/pages/AdminDashboardPage';
import { AdminProductsPage } from './admin/pages/AdminProductsPage';
import { AdminProductEditorPage } from './admin/pages/AdminProductEditorPage';
import { AdminInventoryPage } from './admin/pages/AdminInventoryPage';
import { AdminCategoriesPage, AdminCollectionsPage } from './admin/pages/AdminTaxonomyPages';
import { AdminOrdersPage } from './admin/pages/AdminOrdersPage';
import { AdminOrderDetailPage } from './admin/pages/AdminOrderDetailPage';
import { AdminPaymentsPage } from './admin/pages/AdminPaymentsPage';
import { AdminReturnsPage } from './admin/pages/AdminReturnsPage';
import {
  AdminCMSPage,
  AdminCouponsPage,
  AdminNewsletterPage,
} from './admin/pages/AdminMarketingPages';
import {
  AdminCustomersPage,
  AdminTicketsPage,
} from './admin/pages/AdminCustomersTicketsPages';
import {
  AdminPaymentSettingsPage,
  AdminProfilePage,
  AdminShippingSettingsPage,
  AdminStoreSettingsPage,
} from './admin/pages/AdminSettingsPages';

const StorefrontRoutes: React.FC = () => {
  const location = useLocation();
  const [introDone, setIntroDone] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#05070B] text-[#F4F7FA]">
      {!introDone && <IntroLoader onComplete={() => setIntroDone(true)} />}
      <Header />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <PageTransition key={location.pathname}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/new-arrivals" element={<CollectionsPage />} />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </PageTransition>
        </AnimatePresence>
      </main>
      <Footer />
      <CartDrawer />
      <SearchModal />
      <WishlistDrawer />
      <AccountModal />
      <PolicyModal />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <UIProvider>
          <WishlistProvider>
            <CartProvider>
              <SmoothScrollManager />
              <CustomCursor />
              <Routes>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="returns" element={<AdminReturnsPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="products/new" element={<AdminProductEditorPage />} />
                  <Route path="products/:id/edit" element={<AdminProductEditorPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="collections" element={<AdminCollectionsPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="cms" element={<AdminCMSPage />} />
                  <Route path="newsletter" element={<AdminNewsletterPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="tickets" element={<AdminTicketsPage />} />
                  <Route path="settings/store" element={<AdminStoreSettingsPage />} />
                  <Route path="settings/shipping" element={<AdminShippingSettingsPage />} />
                  <Route path="settings/payments" element={<AdminPaymentSettingsPage />} />
                  <Route path="settings/profile" element={<AdminProfilePage />} />
                </Route>
                <Route path="*" element={<StorefrontRoutes />} />
              </Routes>
            </CartProvider>
          </WishlistProvider>
        </UIProvider>
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
