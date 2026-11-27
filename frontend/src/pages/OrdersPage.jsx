import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ordersApi } from "../utils/api";
import { Spinner, Badge, EmptyState, PageHeader, formatDate, formatLongDate, formatCurrency } from "../components/ui";
import { Package, ArrowRight, Plus, Calendar, Store, CheckCircle, Truck } from "lucide-react";

function DeliveryStatusPill({ status }) {
  const map = {
    pending: "bg-gray-100 text-gray-600",
    processing: "bg-yellow-100 text-yellow-700",
    shipped: "bg-blue-100 text-blue-700",
    out_for_delivery: "bg-purple-100 text-purple-700",
    delivered: "bg-green-100 text-green-700",
  };
  const label = status ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Pending";
  const cls = map[status] || "bg-gray-100 text-gray-600";
  const Icon = status === "delivered" ? CheckCircle : Truck;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      <Icon className="h-3 w-3" /> {label}
    </span>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersApi.list().then((r) => setOrders(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <PageHeader title="My Orders" subtitle={`${orders.length} order${orders.length !== 1 ? "s" : ""} total`} />
        <Link to="/shop" className="btn-primary flex items-center gap-2 text-sm">
          <Store className="h-4 w-4" /> Shop
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="card">
          <EmptyState icon={Package} title="No orders yet" description="Browse the shop and place your first order to get started." />
          <div className="flex justify-center mt-4">
            <Link to="/shop" className="btn-primary flex items-center gap-2">
              <Plus className="h-4 w-4" /> Browse Shop
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="card flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="bg-blue-100 p-3 rounded-xl">
                  <Package className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Order #{o.id}</p>
                  <p className="text-sm text-gray-500">{o.description}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Ordered {formatDate(o.created_at)}
                    {o.delivery_date ? ` · Delivered ${formatDate(o.delivery_date)}` : ""}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <DeliveryStatusPill status={o.delivery_status || "pending"} />
                    <Calendar className="h-3.5 w-3.5 text-blue-600 shrink-0 ml-1" />
                    {o.estimated_delivery_date ? (
                      <span className="font-semibold text-blue-700">
                        Est. Delivery: {formatLongDate(o.estimated_delivery_date)}
                      </span>
                    ) : (
                      <span className="text-gray-500">Delivery date will be updated soon.</span>
                    )}
                  </div>
                  {o.delivery_note && (
                    <p className="text-xs text-gray-500 mt-0.5 italic">Note: {o.delivery_note}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-bold text-gray-900">{formatCurrency(o.total_amount)}</p>
                  <Badge value={o.status} />
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
