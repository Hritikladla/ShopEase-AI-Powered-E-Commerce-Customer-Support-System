import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ordersApi, ticketsApi, refundsApi } from "../utils/api";
import { Spinner, Badge, StatCard, formatDate, formatLongDate, formatCurrency } from "../components/ui";
import { Package, Ticket, RefreshCw, Plus, ArrowRight, ShoppingCart, Calendar, Truck } from "lucide-react";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      ordersApi.list(),
      ticketsApi.list(),
      refundsApi.list(),
    ]).then(([o, t, r]) => {
      setOrders(o.data.slice(0, 3));
      setTickets(t.data.slice(0, 5));
      setRefunds(r.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;
  }

  const openTickets = tickets.filter((t) => !["resolved", "closed"].includes(t.status)).length;
  const pendingRefunds = refunds.filter((r) => ["pending", "escalated"].includes(r.status)).length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user.name.split(" ")[0]} 👋</h1>
        <p className="text-gray-500 mt-1">Here's an overview of your account</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Orders" value={orders.length > 3 ? "3+" : orders.length} icon={Package} color="blue" />
        <StatCard label="Open Tickets" value={openTickets} icon={Ticket} color={openTickets > 0 ? "yellow" : "green"} />
        <StatCard label="Pending Refunds" value={pendingRefunds} icon={RefreshCw} color={pendingRefunds > 0 ? "red" : "green"} />
      </div>

      {/* Latest Order Estimated Delivery Tracking Card */}
      {orders.length > 0 && (
        <div className={`card mb-6 ${orders[0].delivery_status === "delivered" ? "border-green-200 bg-green-50/40" : "border-blue-200 bg-blue-50/40"}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-xl ${orders[0].delivery_status === "delivered" ? "bg-green-100" : "bg-blue-100"}`}>
                <Truck className={`h-5 w-5 ${orders[0].delivery_status === "delivered" ? "text-green-600" : "text-blue-600"}`} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-gray-900 text-sm">
                    Latest Order #{orders[0].id}
                  </p>
                  <Badge value={orders[0].delivery_status || orders[0].status} />
                </div>
                <p className={`text-sm font-medium mt-1 flex items-center gap-1.5 ${orders[0].delivery_status === "delivered" ? "text-green-800" : "text-blue-800"}`}>
                  <Calendar className={`h-4 w-4 shrink-0 ${orders[0].delivery_status === "delivered" ? "text-green-600" : "text-blue-600"}`} />
                  {orders[0].delivery_status === "delivered" && orders[0].actual_delivery_date
                    ? `Delivered on ${formatLongDate(orders[0].actual_delivery_date)}`
                    : orders[0].estimated_delivery_date
                    ? `Estimated Delivery: ${formatLongDate(orders[0].estimated_delivery_date)}`
                    : "Delivery date will be updated soon."}
                </p>
                {orders[0].delivery_note && (
                  <p className="text-xs text-gray-600 mt-1">
                    Note: {orders[0].delivery_note}
                  </p>
                )}
              </div>
            </div>
            <Link
              to={`/orders/${orders[0].id}`}
              className="btn-secondary text-xs py-1.5 px-3 shrink-0 self-start sm:self-center"
            >
              Track Order
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Recent Orders</h2>
            <Link to="/orders" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-gray-400 text-sm mb-3">No orders yet.</p>
              <Link to="/orders/new" className="btn-primary inline-flex items-center gap-2 text-sm">
                <ShoppingCart className="h-4 w-4" /> Place your first order
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Link key={o.id} to={`/orders/${o.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors">
                  <div>
                    <p className="font-medium text-sm text-gray-900">Order #{o.id}</p>
                    <p className="text-xs text-gray-500">{o.description} · {formatDate(o.created_at)}</p>
                    <p className="text-xs text-blue-700 mt-0.5">
                      {o.estimated_delivery_date
                        ? `Estimated Delivery: ${formatLongDate(o.estimated_delivery_date)}`
                        : "Delivery date will be updated soon."}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatCurrency(o.total_amount)}</p>
                    <Badge value={o.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tickets */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Support Tickets</h2>
            <div className="flex items-center gap-2">
              <Link to="/tickets/new" className="flex items-center gap-1 text-sm btn-primary py-1 px-3">
                <Plus className="h-3 w-3" /> New
              </Link>
              <Link to="/tickets" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
          {tickets.length === 0 ? (
            <p className="text-gray-400 text-sm">No tickets yet. <Link to="/tickets/new" className="text-blue-600">Create one</Link></p>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <Link key={t.id} to={`/tickets/${t.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-gray-900 truncate">{t.subject}</p>
                    <p className="text-xs text-gray-500">{formatDate(t.created_at)}</p>
                  </div>
                  <div className="ml-2 shrink-0">
                    <Badge value={t.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Refund status */}
      {refunds.length > 0 && (
        <div className="card mt-6">
          <h2 className="font-semibold text-gray-900 mb-4">Refund Requests</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2 font-medium">Refund ID</th>
                  <th className="pb-2 font-medium">Order</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {refunds.map((r) => (
                  <tr key={r.id} className="py-2">
                    <td className="py-2 font-mono text-xs">#{r.id}</td>
                    <td className="py-2">Order #{r.order_id}</td>
                    <td className="py-2 font-semibold">{formatCurrency(r.amount)}</td>
                    <td className="py-2"><Badge value={r.status} /></td>
                    <td className="py-2 text-gray-500">{formatDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
