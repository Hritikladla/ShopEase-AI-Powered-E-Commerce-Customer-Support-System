import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import Navbar from "./components/Navbar";

// Pages
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CustomerDashboard from "./pages/CustomerDashboard";
import ShopPage from "./pages/ShopPage";
import CartPage from "./pages/CartPage";
import OrdersPage from "./pages/OrdersPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import TicketsPage from "./pages/TicketsPage";
import TicketDetailPage from "./pages/TicketDetailPage";
import CreateTicketPage from "./pages/CreateTicketPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import AdminTicketsPage from "./pages/admin/AdminTicketsPage";
import AdminTicketDetailPage from "./pages/admin/AdminTicketDetailPage";
import AdminRefundsPage from "./pages/admin/AdminRefundsPage";
import AdminEscalationsPage from "./pages/admin/AdminEscalationsPage";

function RequireAuth({ children, adminOnly = false }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

function RequireGuest({ children }) {
  const { user } = useAuth();
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/shop"} replace />;
  return children;
}

function Layout({ children }) {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-gray-50">
      {user && <Navbar />}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            {/* Guest routes */}
            <Route path="/login" element={<RequireGuest><LoginPage /></RequireGuest>} />
            <Route path="/register" element={<RequireGuest><RegisterPage /></RequireGuest>} />

            {/* Customer routes */}
            <Route path="/shop" element={<RequireAuth><Layout><ShopPage /></Layout></RequireAuth>} />
            <Route path="/cart" element={<RequireAuth><Layout><CartPage /></Layout></RequireAuth>} />
            <Route path="/dashboard" element={<RequireAuth><Layout><CustomerDashboard /></Layout></RequireAuth>} />
            <Route path="/orders" element={<RequireAuth><Layout><OrdersPage /></Layout></RequireAuth>} />
            <Route path="/orders/:id" element={<RequireAuth><Layout><OrderDetailPage /></Layout></RequireAuth>} />
            <Route path="/tickets" element={<RequireAuth><Layout><TicketsPage /></Layout></RequireAuth>} />
            <Route path="/tickets/new" element={<RequireAuth><Layout><CreateTicketPage /></Layout></RequireAuth>} />
            <Route path="/tickets/:id" element={<RequireAuth><Layout><TicketDetailPage /></Layout></RequireAuth>} />

            {/* Admin routes */}
            <Route path="/admin" element={<RequireAuth adminOnly><Layout><AdminDashboard /></Layout></RequireAuth>} />
            <Route path="/admin/orders" element={<RequireAuth adminOnly><Layout><AdminOrdersPage /></Layout></RequireAuth>} />
            <Route path="/admin/tickets" element={<RequireAuth adminOnly><Layout><AdminTicketsPage /></Layout></RequireAuth>} />
            <Route path="/admin/tickets/:id" element={<RequireAuth adminOnly><Layout><AdminTicketDetailPage /></Layout></RequireAuth>} />
            <Route path="/admin/refunds" element={<RequireAuth adminOnly><Layout><AdminRefundsPage /></Layout></RequireAuth>} />
            <Route path="/admin/escalations" element={<RequireAuth adminOnly><Layout><AdminEscalationsPage /></Layout></RequireAuth>} />

            {/* Default */}
            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/shop"} replace />;
}
