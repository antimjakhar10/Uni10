import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useLayoutEffect, lazy, Suspense } from "react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import "@/styles/inputs.css";

// Lazy load route components for better performance
const Index = lazy(() => import("./pages/Index"));
const Shop = lazy(() => import("./pages/Shop"));
const NewArrivals = lazy(() => import("./pages/NewArrivals"));
const CollectionDetail = lazy(() => import("./pages/CollectionDetail"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const AllInfluencersPage = lazy(() => import("./pages/AllInfluencersPage"));
const InfluencerImageDetailPage = lazy(() => import("./pages/InfluencerImageDetailPage"));
const AllVideosPage = lazy(() => import("./pages/AllVideosPage"));
const Cart = lazy(() => import("./pages/Cart"));
const Auth = lazy(() => import("./pages/Auth"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Products = lazy(() => import("./pages/Products"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const Contact = lazy(() => import("./pages/Contact"));
// Don't lazy load Admin and AdminLogin to avoid Router context issues
import Admin from "./pages/Admin";
import AdminLogin from "./pages/AdminLogin";
const AdminSupportCenter = lazy(() => import("./pages/AdminSupportCenter"));
const NewTicket = lazy(() => import("./pages/NewTicket"));
const SupportTickets = lazy(() => import("./pages/SupportTickets"));
const AccountShipments = lazy(() => import("./pages/AccountShipments"));
const AccountProfile = lazy(() => import("./pages/AccountProfile"));
const InvoicePage = lazy(() => import("./pages/InvoicePage").then(m => ({ default: m.InvoicePage })));
const NotFound = lazy(() => import("./pages/NotFound"));
const CheckoutPayment = lazy(() => import("./pages/CheckoutPayment"));
const PageDetail = lazy(() => import("./pages/PageDetail"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));
const AdminReturns = lazy(() => import("./pages/AdminReturns"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const AdminTracking = lazy(() => import("./pages/AdminTracking"));
const ProductRedirect = lazy(() => import("./pages/ProductRedirect"));
const ShippingPolicyPage = lazy(() => import("./pages/ShippingPolicyPage").then(m => ({ default: m.ShippingPolicyPage })));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage").then(m => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import("./pages/TermsOfServicePage").then(m => ({ default: m.TermsOfServicePage })));
const ReturnPolicyPage = lazy(() => import("./pages/ReturnPolicyPage").then(m => ({ default: m.ReturnPolicyPage })));
const BestSellerProducts = lazy(() => import("./pages/BestSellerProducts"));
const FAQPage = lazy(() => import("./pages/FAQPage"));

// Admin protected route — Navigate is now properly imported above
const AdminProtectedRoute = () => {
  const { user, loading } = useAuth();

  // Wait for auth to resolve before deciding
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }
  
  if (user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Admin />;
};

/**
 * Robust scroll control on navigation.
 */
function ScrollManager() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if ("scrollRestoration" in history) {
      const prev = (history as any).scrollRestoration;
      (history as any).scrollRestoration = "manual";
      return () => {
        (history as any).scrollRestoration = prev || "auto";
      };
    }
  }, []);

  useLayoutEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        (el as HTMLElement).scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    const containers: (Element | null | undefined)[] = [
      document.scrollingElement,
      document.documentElement,
      document.body,
      ...Array.from(document.querySelectorAll('[data-scroll-root]')),
      ...Array.from(document.querySelectorAll('.scroll-container')),
      ...Array.from(document.querySelectorAll('main[role="main"]')),
    ];

    containers.forEach((node) => {
      const el = node as HTMLElement | undefined;
      if (!el) return;
      try {
        if (el.scrollHeight > el.clientHeight) {
          el.scrollTop = 0;
          el.scrollLeft = 0;
        }
      } catch { /* noop */ }
    });
  }, [pathname, search, hash]);

  return null;
}

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WishlistProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <CartProvider>
              <ScrollManager />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/shop/new-arrivals" element={<NewArrivals />} />
                  <Route path="/products/:slug" element={<ProductDetail />} />
                  <Route path="/products" element={<Products />} />
                  <Route path="/collection/:slug" element={<CollectionDetail />} />
                  <Route path="/all-influencers" element={<AllInfluencersPage />} />
                  <Route path="/influencer-collections/:id" element={<InfluencerImageDetailPage />} />
                  <Route path="/videos" element={<AllVideosPage />} />
                  <Route path="/product/:id" element={<ProductRedirect />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<CheckoutPayment />} />
                  <Route path="/orders/success" element={<OrderSuccess />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/help-center" element={<HelpCenter />} />
                  <Route path="/support" element={<SupportTickets />} />
                  <Route path="/support/new" element={<NewTicket />} />
                  <Route path="/account/support" element={<SupportTickets />} />
                  <Route path="/account/support/new" element={<NewTicket />} />
                  <Route path="/account/shipments" element={<AccountShipments />} />
                  <Route path="/account/profile" element={<AccountProfile />} />
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin" element={<AdminProtectedRoute />}>
                    <Route path="support" element={<AdminSupportCenter />} />
                    <Route path="support/new" element={<NewTicket />} />
                    <Route path="returns" element={<AdminReturns />} />
                    <Route path="tracking" element={<AdminTracking />} />
                    <Route path="orders/:id/invoice" element={<InvoicePage />} />
                  </Route>
                  <Route path="/account/orders/:id/invoice" element={<InvoicePage />} />
                  <Route path="/my-orders" element={<MyOrders />} />
                  <Route path="/track-order/:orderId" element={<TrackOrder />} />
                  <Route path="/page/:slug" element={<PageDetail />} />
                  <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
                  <Route path="/return-policy" element={<ReturnPolicyPage />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms-of-service" element={<TermsOfServicePage />} />
                  <Route path="/faq" element={<FAQPage />} />
                  <Route path="/best-sellers" element={<BestSellerProducts />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/shipping" element={<HelpCenter />} />
                  <Route path="/returns" element={<HelpCenter />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </CartProvider>
          </TooltipProvider>
        </WishlistProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;