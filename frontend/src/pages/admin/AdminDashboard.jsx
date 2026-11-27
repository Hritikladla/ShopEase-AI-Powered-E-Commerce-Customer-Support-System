import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ticketsApi, refundsApi, escalationsApi, adminOrdersApi } from "../../utils/api";
import { Spinner, Badge, StatCard, formatDate, formatLongDate, formatCurrency } from "../../components/ui";
import { Ticket, AlertTriangle, RefreshCw, ArrowRight, Clock, Package, Calendar } from "lucide-react";

export default function AdminDashboard() {
  const [tickets, setTickets] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      ticketsApi.list(),
      refundsApi.list(),
      escalationsApi.list(),
      adminOrdersApi.list(),
    ])
      .then(([t, r, e, o]) => {
        setTickets(t.data);
        setRefunds(r.data);
        setEscalations(e.data);
        setOrders(o.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  const openTickets = tickets.filter((t) => t.status === "open").length;
  const escalatedTickets = tickets.filter((t) => t.status === "escalated").length;
  const pendingRefunds = refunds.filter((r) => ["pending", "escalated"].includes(r.status)).length;
  const pendingEscalations = escalations.filter((e) => e.decision === "pending").length;

  const recentTickets = [...tickets].slice(0, 6);
  const pendingRefundList = refunds.filter((r) => ["pending", "escalated"].includes(r.status)).slice(0, 5);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Support operations overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Open Tickets" value={openTickets} icon={Ticket} color="blue" />
        <StatCard label="Escalated" value={escalatedTickets} icon={AlertTriangle} color="red" />
        <StatCard label="Pending Refunds" value={pendingRefunds} icon={RefreshCw} color="yellow" />
        <StatCard label="Pending Escalations" value={pendingEscalations} icon={Clock} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent tickets */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Recent Tickets</h2>
            <Link to="/admin/tickets" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {recentTickets.length === 0 ? (
            <p className="text-gray-400 text-sm">No tickets yet.</p>
          ) : (
            <div className="space-y-2">
              {recentTickets.map((t) => (
                <Link
                  key={t.id}
                  to={`/admin/tickets/${t.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{t.subject}</p>
                    <p className="text-xs text-gray-500">{t.category} · {formatDate(t.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3 shrink-0">
                    <Badge value={t.status} />
                    <Badge value={t.priority} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Pending refunds */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Pending Refunds</h2>
            <Link to="/admin/refunds" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {pendingRefundList.length === 0 ? (
            <p className="text-gray-400 text-sm">No pending refunds.</p>
          ) : (
            <div className="space-y-2">
              {pendingRefundList.map((r) => (
                <Link
                  key={r.id}
                  to="/admin/refunds"
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">Refund #{r.id}</p>
                    <p className="text-xs text-gray-500 truncate max-w-[180px]">{r.reason}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3 shrink-0">
                    <span className="font-semibold text-sm">{formatCurrency(r.amount)}</span>
                    <Badge value={r.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pending escalations alert */}
      {pendingEscalations > 0 && (
        <div className="mt-6 flex items-center justify-between bg-orange-50 border border-orange-200 rounded-xl px-6 py-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-orange-500 shrink-0" />
            <div>
              <p className="font-semibold text-orange-800">
                {pendingEscalations} escalation{pendingEscalations !== 1 ? "s" : ""} require your review
              </p>
              <p className="text-sm text-orange-600">These cases need a human decision before proceeding.</p>
            </div>
          </div>
          <Link to="/admin/escalations" className="btn-primary shrink-0 ml-4">
            Review Now
          </Link>
        </div>
      )}

      {/* Recent Orders & Estimated Delivery */}
      <div className="card mt-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-blue-600" />
            <h2 className="font-semibold text-gray-900">Customer Orders & Delivery Dates</h2>
          </div>
          <Link to="/admin/orders" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
            Manage all orders <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-gray-400 text-sm">No customer orders yet.</p>
        ) : (
          <div className="space-y-2">
            {orders.slice(0, 5).map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900">
                    Order #{o.id} · {o.customer_name || `Customer #${o.customer_id}`}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{o.description || o.category}</p>
                </div>
                <div className="flex items-center gap-3 ml-3 shrink-0">
                  {o.estimated_delivery_date ? (
                    <span className="inline-flex items-center gap-1 text-xs text-green-700 font-medium">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatLongDate(o.estimated_delivery_date)}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">EDD not set</span>
                  )}
                  <Badge value={o.status} />
                  <Link to="/admin/orders" className="text-xs text-blue-600 hover:underline font-medium">
                    {o.estimated_delivery_date ? "Update" : "Set Date"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
