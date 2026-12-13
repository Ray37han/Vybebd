import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense, Component } from 'react';
import { LazyMotion, domAnimation } from 'framer-motion';
import AnnouncementBar from './components/AnnouncementBar';
import Navbar from './components/Navbar.optimized';
import Footer from './components/Footer';
import BottomDock from './components/mobile/BottomDock';
import BackToTop from './components/BackToTop';
import VybePageTransitions from './components/VybePageTransitions';
import CheckoutSkeleton from './components/CheckoutSkeleton';
import LoadingStore from './components/LoadingStore';
import ProtectedRoute from './components/ProtectedRoute';
import { AnalyticsProvider } from './context/AnalyticsContext';
import SmoothScroll from './components/SmoothScroll';
import { ScrollProgressRail } from './motion';
import './components/PageTransitions.css';
import { initMetaPixel, trackPageView } from './utils/metaPixel';
import { captureAttribution } from './utils/attribution';

import Home from './pages/Home';

const Products = lazy(() => import('./pages/Products'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Customize = lazy(() => import('./pages/Customize'));
const Cart = lazy(() => import('./pages/Cart'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const Account = lazy(() => import('./pages/Account'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const NotFound = lazy(() => import('./pages/NotFound'));

const HomeDecor = lazy(() => import('./pages/HomeDecor'));
const SolarWobbler = lazy(() => import('./pages/SolarWobbler'));

const Checkout = lazy(() => import('./pages/QuickCheckout'));
const OrderSuccess = lazy(() => import('./pages/OrderConfirmed'));

// Lazy-loaded Admin Shell & 10 Admin Ops Pages
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminFeaturedPosters = lazy(() => import('./pages/admin/FeaturedPosters'));
const AdminHeroItems = lazy(() => import('./pages/admin/HeroItems'));
const AdminCustomOrders = lazy(() => import('./pages/admin/AdminCustomOrders'));
const AdminCustomApprovals = lazy(() => import('./pages/admin/CustomApprovals'));
const AdminBulkImport = lazy(() => import('./pages/admin/BulkImport'));
const AdminAnalytics = lazy(() => import('./pages/admin/Analytics'));
const DeliveryDashboard = lazy(() => import('./pages/admin/DeliveryDashboard'));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }
  render() {
    if (this.state.hasError) {
      const clearCartAndReload = () => {
        try {
          localStorage.removeItem('cart-storage');
        } catch {
          // ignore
        }
        window.location.href = '/';
      };
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-canvas text-ink">
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion mb-2">
            RUNTIME RECOVERY
          </p>
          <h2 className="font-display text-2xl font-bold mb-2">Something went wrong</h2>
          <p className="text-sm text-ink-secondary mb-2">
            Refresh the page or reset your local bag state to continue.
          </p>
          <p className="font-mono text-xs text-ink-muted mb-6">{this.state.error?.message}</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href="/"
              className="min-h-[44px] px-5 py-2.5 bg-ink text-canvas font-mono text-xs uppercase tracking-wider inline-flex items-center"
            >
              Go to Home
            </a>
            <button
              type="button"
              onClick={clearCartAndReload}
              className="min-h-[44px] px-5 py-2.5 bg-vermilion text-white font-mono text-xs uppercase tracking-wider cursor-pointer"
            >
              Clear Bag &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AdminRoute({ children }) {
  return (
    <ProtectedRoute adminOnly>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  );
}

function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    initMetaPixel();
  }, []);

  useEffect(() => {
    captureAttribution();
  }, [location.search]);

  useEffect(() => {
    window.scrollTo(0, 0);
    trackPageView(location.pathname);
  }, [location.pathname]);

  return (
    <ErrorBoundary>
      <AnalyticsProvider>
        <LazyMotion features={domAnimation} strict>
          <SmoothScroll>
            <div className="min-h-screen flex flex-col bg-canvas text-ink">
              <ScrollProgressRail />
              {!isAdminRoute && <AnnouncementBar />}
              {!isAdminRoute && <Navbar />}

              <main className="flex-grow">
                <VybePageTransitions location={location}>
                  <Suspense fallback={<LoadingStore text="Loading exhibition..." />}>
                    <Routes location={location}>
                      <Route path="/" element={<Home />} />
                      <Route path="/products" element={<Products />} />
                      <Route path="/products/:id" element={<ProductDetail />} />
                      <Route path="/home-decor" element={<HomeDecor />} />
                      <Route path="/solar-wobbler" element={<SolarWobbler />} />
                      <Route path="/customize" element={<Customize />} />
                      <Route path="/cart" element={<Cart />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />
                      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                      <Route path="/terms-of-service" element={<TermsOfService />} />

                      <Route
                        path="/checkout"
                        element={
                          <Suspense fallback={<CheckoutSkeleton />}>
                            <Checkout />
                          </Suspense>
                        }
                      />
                      <Route
                        path="/quick-checkout"
                        element={
                          <Suspense fallback={<CheckoutSkeleton />}>
                            <Checkout />
                          </Suspense>
                        }
                      />
                      <Route
                        path="/order-success"
                        element={
                          <Suspense fallback={<CheckoutSkeleton />}>
                            <OrderSuccess />
                          </Suspense>
                        }
                      />
                      <Route
                        path="/order-confirmed"
                        element={
                          <Suspense fallback={<CheckoutSkeleton />}>
                            <OrderSuccess />
                          </Suspense>
                        }
                      />

                      <Route
                        path="/my-orders"
                        element={
                          <ProtectedRoute>
                            <MyOrders />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/account"
                        element={
                          <ProtectedRoute>
                            <Account />
                          </ProtectedRoute>
                        }
                      />

                      {/* Admin Operations Routes wrapped in AdminLayout */}
                      <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                      <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
                      <Route path="/admin/categories" element={<AdminRoute><AdminCategories /></AdminRoute>} />
                      <Route path="/admin/orders" element={<AdminRoute><DeliveryDashboard /></AdminRoute>} />
                      <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
                      <Route path="/admin/featured-posters" element={<AdminRoute><AdminFeaturedPosters /></AdminRoute>} />
                      <Route path="/admin/hero-items" element={<AdminRoute><AdminHeroItems /></AdminRoute>} />
                      <Route path="/admin/custom-orders" element={<AdminRoute><AdminCustomOrders /></AdminRoute>} />
                      <Route path="/admin/custom-approvals" element={<AdminRoute><AdminCustomApprovals /></AdminRoute>} />
                      <Route path="/admin/bulk-import" element={<AdminRoute><AdminBulkImport /></AdminRoute>} />
                      <Route path="/admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </VybePageTransitions>
              </main>

              {!isAdminRoute && <Footer />}
              {!isAdminRoute && <BottomDock />}
              {!isAdminRoute && <BackToTop />}
            </div>
          </SmoothScroll>
        </LazyMotion>
      </AnalyticsProvider>
    </ErrorBoundary>
  );
}

export default App;
