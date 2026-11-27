import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { ShoppingBag, LogOut, LayoutDashboard, Ticket, Package, User, Store, ShoppingCart } from "lucide-react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isAdmin = user?.role === "admin";

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2">
            <ShoppingBag className="h-7 w-7 text-blue-600" />
            <span className="font-bold text-lg text-gray-900">ShopEase</span>
            {isAdmin && (
              <span className="ml-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                Admin
              </span>
            )}
          </Link>

          {/* Nav links */}
          {user && (
            <div className="flex items-center gap-1">
              {isAdmin ? (
                <>
                  <NavLink to="/admin" icon={LayoutDashboard}>Dashboard</NavLink>
                  <NavLink to="/admin/orders" icon={Package}>Orders</NavLink>
                  <NavLink to="/admin/tickets" icon={Ticket}>Tickets</NavLink>
                  <NavLink to="/admin/refunds" icon={Package}>Refunds</NavLink>
                  <NavLink to="/admin/escalations" icon={Package}>Escalations</NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/shop" icon={Store}>Shop</NavLink>
                  <NavLink to="/dashboard" icon={LayoutDashboard}>Dashboard</NavLink>
                  <NavLink to="/orders" icon={Package}>Orders</NavLink>
                  <NavLink to="/tickets" icon={Ticket}>Tickets</NavLink>
                  {/* Cart icon with badge */}
                  <Link
                    to="/cart"
                    className="relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span className="hidden sm:block">Cart</span>
                    {totalItems > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-bold">
                        {totalItems > 9 ? "9+" : totalItems}
                      </span>
                    )}
                  </Link>
                </>
              )}

              <div className="ml-3 flex items-center gap-3 pl-3 border-l border-gray-200">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:block font-medium">{user.name}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 transition-colors"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:block">Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:block">{children}</span>
    </Link>
  );
}
