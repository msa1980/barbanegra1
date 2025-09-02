import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { PaymentMethodsProvider } from "@/contexts/PaymentMethodsContext";
import AuthErrorHandler from "@/components/AuthErrorHandler";
import AuthRedirect from "@/components/AuthRedirect";
import ProtectedRoute from "@/components/ProtectedRoute";
import { initializeSalonConfig } from "@/lib/initDatabase";
import Index from "./pages/Index";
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
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentCancel from "./pages/PaymentCancel";
import PaymentCheckout from "./pages/PaymentCheckout";
import TestPayment from "./pages/TestPayment";
import DebugReports from "./components/DebugReports";
import TestReportsQueries from "./components/TestReportsQueries";
import ReportsFixed from "./components/ReportsFixed";
import CreateTestData from "./components/CreateTestData";
import TestAppointmentStats from "./components/TestAppointmentStats";
import TestWeeklyRevenue from "./components/TestWeeklyRevenue";
import TestCustomerStats from "./components/TestCustomerStats";

const queryClient = new QueryClient();

function App() {
  useEffect(() => {
    initializeSalonConfig();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <PaymentMethodsProvider>
        <AuthProvider>
          <AuthErrorHandler>
            <TooltipProvider>
            <Toaster />
            <BrowserRouter
              future={{
                v7_startTransition: true,
                v7_relativeSplatPath: true,
              }}
            >
              <AuthRedirect>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/public-login" element={<PublicLogin />} />
                  <Route path="/admin-login" element={<AdminLogin />} />
                  <Route path="/booking" element={<PublicBooking />} />
                  
                  {/* Rota pública para clientes logados */}
                  <Route path="/enhanced-booking" element={<EnhancedBooking />} />
                  
                  {/* Rotas de pagamento */}
                   <Route path="/payment-checkout" element={<PaymentCheckout />} />
                   <Route path="/payment-success" element={<PaymentSuccess />} />
                   <Route path="/payment-cancel" element={<PaymentCancel />} />
                   
                   {/* Rota de teste para verificação de pagamento */}
                   <Route path="/test-payment" element={<TestPayment />} />
                   
                   {/* Rota de debug para relatórios */}
                   <Route path="/debug-reports" element={<DebugReports />} />
                   
                   {/* Rota de teste das queries dos relatórios */}
                   <Route path="/test-reports-queries" element={<TestReportsQueries />} />
                   
                   {/* Rota dos relatórios corrigidos */}
                   <Route path="/reports-fixed" element={<ReportsFixed />} />
                   
                   {/* Rota para criar dados de teste */}
                   <Route path="/create-test-data" element={<CreateTestData />} />
                   
                   {/* Rota para testar estatísticas de agendamentos */}
                   <Route path="/test-appointment-stats" element={<TestAppointmentStats />} />
                   
                   {/* Rota para testar receita semanal */}
                   <Route path="/test-weekly-revenue" element={<TestWeeklyRevenue />} />
                   
                   {/* Rota para testar estatísticas de clientes */}
                   <Route path="/test-customer-stats" element={<TestCustomerStats />} />
                  
                  {/* Rotas protegidas para funcionários (admin e superadmin) */}
                  <Route path="/dashboard" element={
                    <ProtectedRoute requiredPermission="canViewAppointments">
                      <Index />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/appointments" element={
                    <ProtectedRoute requiredPermission="canManageAppointments">
                      <Appointments />
                    </ProtectedRoute>
                  } />
                  
                  {/* Rotas exclusivas para superadmin */}
                  <Route path="/clients" element={
                    <ProtectedRoute requiredPermission="canManageCustomers">
                      <Clients />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/services" element={
                    <ProtectedRoute requiredPermission="canManageServices">
                      <Services />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/employees" element={
                    <ProtectedRoute requiredPermission="canManageEmployees">
                      <Employees />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/settings" element={
                    <ProtectedRoute requiredPermission="canManageSettings">
                      <Settings />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/reports" element={
                    <ProtectedRoute requiredPermission="canViewReports">
                      <Reports />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/loyalty" element={
                    <ProtectedRoute requiredPermission="canManageLoyalty">
                      <Loyalty />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/financial" element={
                    <ProtectedRoute requiredPermission="canManageFinances">
                      <Financial />
                    </ProtectedRoute>
                  } />
                </Routes>
              </AuthRedirect>
            </BrowserRouter>
            </TooltipProvider>
          </AuthErrorHandler>
        </AuthProvider>
      </PaymentMethodsProvider>
    </QueryClientProvider>
  );
}

export default App;
