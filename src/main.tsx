import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import { CouponRefreshProvider } from "./hooks/useCouponRefresh";

// Lazy load App itself to split the initial bundle
const App = lazy(() => import("./App"));

// Configure React Query with optimal caching for performance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh for 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes - cache data for 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

// Workaround for the "ResizeObserver loop completed with undelivered notifications"
// Some browsers throw this error intermittently; swallow known ResizeObserver errors
// to avoid noisy logs or uncaught exceptions that crash the app.
if (typeof window !== "undefined" && (window as any).ResizeObserver) {
  const RO = (window as any).ResizeObserver as typeof ResizeObserver;
  const originalObserve = RO.prototype.observe;

  RO.prototype.observe = function (this: ResizeObserver, ...args: any[]) {
    try {
      return originalObserve.apply(this, args);
    } catch (e: any) {
      // Ignore the specific ResizeObserver loop errors which are non-actionable
      if (e instanceof Error && /ResizeObserver loop (limit exceeded|completed)/i.test(e.message)) {
        // swallow
        return;
      }
      throw e;
    }
  };
}

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    }>
      <CouponRefreshProvider>
        <App />
      </CouponRefreshProvider>
    </Suspense>
  </QueryClientProvider>
);
