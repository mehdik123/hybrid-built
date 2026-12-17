import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider } from "@/contexts/AppContext";
import { SmoothScrollProvider } from "@/providers/SmoothScrollProvider";
import GlobalEffects from "@/components/GlobalEffects";
import Coaching from "./pages/Coaching";

const FreeToolPage = lazy(() => import("./pages/FreeToolPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppProvider>
      <SmoothScrollProvider>
        <TooltipProvider>
          <GlobalEffects />
          <Toaster />
          <Sonner />
          <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Suspense fallback={<div className="min-h-screen bg-ink" aria-hidden />}>
              <Routes>
                <Route path="/" element={<Coaching />} />
                <Route path="/coaching" element={<Navigate to="/" replace />} />
                {/* Product is coming soon: stay on the landing page, popup opens from the products card */}
                <Route
                  path="/hybrid-athlete-blueprint"
                  element={<Navigate to="/#products" replace state={{ comingSoon: true }} />}
                />
                <Route
                  path="/hybrid-build"
                  element={<Navigate to="/#products" replace state={{ comingSoon: true }} />}
                />
                <Route path="/home" element={<Navigate to="/" replace />} />
                <Route path="/free-tool" element={<FreeToolPage />} />
                <Route path="/split-finder" element={<FreeToolPage />} />
                <Route path="/products" element={<Navigate to="/#products" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </SmoothScrollProvider>
    </AppProvider>
  </QueryClientProvider>
);

export default App;
