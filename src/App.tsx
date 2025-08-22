import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import AuthErrorHandler from "@/components/AuthErrorHandler";
import AuthRedirect from "@/components/AuthRedirect";
import { initializeSalonConfig } from "@/lib/initDatabase";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import PublicLogin from "./pages/PublicLogin";
import AdminLogin from "./pages/AdminLogin";
import LandingPage from "./pages/LandingPage";
import Clients from "./pages/Clients";
import Services from "./pages/Services";
import Employees from "./pages/Employees";
import Appointments from "./pages/Appointments";
import Settings from "./pages/Settings";
import Reports from "./pages/Reports";
import Loyalty from "./pages/Loyalty";
import Financial from "./pages/Financial";
import PublicBooking from "./pages/PublicBooking";
import EnhancedBooking from "./pages/EnhancedBooking";

const queryClient = new QueryClient();

function App() {
  useEffect(() => {
    initializeSalonConfig();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthErrorHandler>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AuthRedirect>
                <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/dashboard" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/public-login" element={<PublicLogin />} />
              <Route path="/admin-login" element={<AdminLogin />} />
                  <Route path="/booking" element={<PublicBooking />} />
                  <Route path="/enhanced-booking" element={<EnhancedBooking />} />
                  <Route path="/clients" element={<Clients />} />
                  <Route path="/services" element={<Services />} />
                  <Route path="/employees" element={<Employees />} />
                  <Route path="/appointments" element={<Appointments />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/loyalty" element={<Loyalty />} />
                  <Route path="/financial" element={<Financial />} />
                </Routes>
              </AuthRedirect>
            </BrowserRouter>
          </TooltipProvider>
        </AuthErrorHandler>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
