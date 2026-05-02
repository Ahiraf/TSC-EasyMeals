import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CartProvider } from "./contexts/CartContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
import Menu from "./pages/Menu";
import Orders from "./pages/Orders";
import Events from "./pages/Events";
import Gallery from "./pages/Gallery";
import Dashboard from "./pages/Dashboard";
import FacultyDashboard from "./pages/FacultyDashboard";
import FacultyPrivileges from "./pages/FacultyPrivileges";
import FacultyReservations from "./pages/FacultyReservations";
import FacultyFeedback from "./pages/FacultyFeedback";
import FacultyBilling from "./pages/FacultyBilling";
import FacultySettings from "./pages/FacultySettings";
import FacultyBulkOrder from "./pages/FacultyBulkOrder";
import AdminDashboard from "./pages/AdminDashboard";
import AdminOrders from "./pages/AdminOrders";
import AdminPayments from "./pages/AdminPayments";
import AdminEvents from "./pages/AdminEvents";
import AdminMenu from "./pages/AdminMenu";
import AdminGallery from "./pages/AdminGallery";
import AdminFacultyReservations from "./pages/AdminFacultyReservations";
import AdminProfile from "./pages/AdminProfile";
import NotFound from "./pages/NotFound";
import { AUTH_CHANGE_EVENT, clearLocalUser, getAuthToken, getLocalUser } from "./lib/auth";

const queryClient = new QueryClient();

const getSessionUser = () => {
  const user = getLocalUser();
  const token = getAuthToken();

  if (!user || !token) return null;
  return user;
};

const App = () => {
  const [currentUser, setCurrentUser] = useState(getSessionUser());
  const isLoggedIn = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';
  const isFaculty = currentUser?.role === 'faculty';

  useEffect(() => {
    const syncAuth = () => setCurrentUser(getSessionUser());
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);

    const user = getLocalUser();
    const token = getAuthToken();
    if (user && !token) {
      clearLocalUser();
      setCurrentUser(null);
    }

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/verify-email" element={<VerifyEmail />} />

              {/* Admin routes - only accessible to admins */}
              {isAdmin ? (
                <>
                  <Route path="/dashboard" element={<Navigate to="/admin" replace />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/orders" element={<AdminOrders />} />
                  <Route path="/admin/payments" element={<AdminPayments />} />
                  <Route path="/admin/events" element={<AdminEvents />} />
                  <Route path="/admin/faculty-reservations" element={<AdminFacultyReservations />} />
                  <Route path="/admin/menu" element={<AdminMenu />} />
                  <Route path="/admin/gallery" element={<AdminGallery />} />
                  <Route path="/admin/profile" element={<AdminProfile />} />
                  <Route path="/gallery" element={<AdminGallery />} />
                  {/* Redirect user routes to admin for admins */}
                  <Route path="/menu" element={<Navigate to="/admin/menu" replace />} />
                  <Route path="/orders" element={<Navigate to="/admin/orders" replace />} />
                  <Route path="/events" element={<Navigate to="/admin/events" replace />} />
                </>
              ) : isFaculty && isLoggedIn ? (
                <>
                  <Route path="/dashboard" element={<FacultyDashboard />} />
                  <Route path="/menu" element={<Menu />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/gallery" element={<Gallery />} />
                  {/* Faculty exclusive routes */}
                  <Route path="/faculty/privileges" element={<FacultyPrivileges />} />
                  <Route path="/faculty/reservations" element={<FacultyReservations />} />
                  <Route path="/faculty/feedback" element={<FacultyFeedback />} />
                  <Route path="/faculty/billing" element={<FacultyBilling />} />
                  <Route path="/faculty/settings" element={<FacultySettings />} />
                  <Route path="/faculty/bulk-orders" element={<FacultyBulkOrder />} />
                  <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
                </>
              ) : isLoggedIn ? (
                <>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/menu" element={<Menu />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/gallery" element={<Gallery />} />
                  <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
                </>
              ) : (
                /* Public users must authenticate for app routes */
                <>
                  <Route path="/dashboard" element={<Navigate to="/login" replace />} />
                  <Route path="/menu" element={<Navigate to="/login" replace />} />
                  <Route path="/orders" element={<Navigate to="/login" replace />} />
                  <Route path="/events" element={<Navigate to="/login" replace />} />
                  <Route path="/gallery" element={<Gallery />} />
                  <Route path="/admin" element={<Navigate to="/login" replace />} />
                </>
              )}

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
