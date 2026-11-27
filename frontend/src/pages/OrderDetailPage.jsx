import { useState, useEffect } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { ordersApi } from "../utils/api";
import { Spinner, Badge, ErrorMsg, formatDate, formatLongDate, formatCurrency } from "../components/ui";
import { ArrowLeft, Plus, CheckCircle, Store, Truck, Calendar, MessageSquare, Package, MapPin } from "lucide-react";

const TIMELINE_STEPS = [
  { key: "pending",          label: "Order Placed",      icon: Package },
  { key: "processing",       label: "Processing",        icon: CheckCircle },
  { key: "shipped",          label: "Shipped",           icon: Truck },
  { key: "out_for_delivery", label: "Out for Delivery",  icon: MapPin },
  { key: "delivered",        label: "Delivered",         icon: CheckCircle },
];

const STATUS_ORDER = ["pending", "processing", "shipped", "out_for_delivery", "delivered"];

function TrackingTimeline({ deliveryStatus, actualDeliveryDate, estimatedDeliveryDate, deliveredByName }) {
  const currentIdx = STATUS_ORDER.indexOf(deliveryStatus || "pending");
  const isDelivered = deliveryStatus === "delivered";

  return (
    <div>
      {isDelivered && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-800 rounded-xl px-4 py-3 mb-4">
          <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-sm">Your order has been delivered! 🎉</p>
            <div className="text-xs mt-1 text-green-700 space-y-0.5">
              {estimatedDeliveryDate && <p>Estimated Delivery: {formatLongDate(estimatedDeliveryDate)}</p>}
              {actualDeliveryDate && <p className="font-medium">Actual Delivery: {formatLongDate(actualDeliveryDate)}</p>}
              {deliveredByName && <p>Confirmed by: {deliveredByName}</p>}
            </div>
          </div>
        </div>
      )}

      {/* Step indicators */}
      <div className="flex items-center justify-between relative">
        {/* Connecting line */}
        <div className="absolute top-4 left-4 right-4 h-0.5 bg-gray-200 z-0" />
        <div
          className="absolute top-4 left-4 h-0.5 bg-blue-500 z-0 transition-all duration-500"
          style={{ width: currentIdx === 0 ? "0%" : `${(currentIdx / (TIMELINE_STEPS.length - 1)) * 100}%` }}
        />

        {TIMELINE_STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          const active = idx === currentIdx;
          const Icon = step.icon;
          return (
            <div key={step.key} className="flex flex-col items-center z-10 flex-1">
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center border-2 transition-all ${
                  done
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "bg-white border-gray-300 text-gray-400"
                } ${active && !isDelivered ? "ring-2 ring-blue-300 ring-offset-1" : ""} ${
                  isDelivered && idx === TIMELINE_STEPS.length - 1 ? "bg-green-600 border-green-600" : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <p className={`text-xs mt-2 text-center leading-tight font-medium ${done ? "text-blue-700" : "text-gray-400"}`}>
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const justOrdered = location.state?.justOrdered;

  const [order, setOrder] = useState(null);
  const [deliveryInfo, setDeliveryInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([ordersApi.get(id), ordersApi.deliveryInfo(id)])
      .then(([orderRes, deliveryRes]) => {
        setOrder(orderRes.data);
        setDeliveryInfo(deliveryRes.data);
      })
      .catch(() => setError("Order not found or access denied."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;
  if (error) return <div className="max-w-lg mx-auto mt-10"><ErrorMsg message={error} /></div>;

  const edd = deliveryInfo?.estimated_delivery_date || order.estimated_delivery_date;
  const note = deliveryInfo?.delivery_note ?? order.delivery_note;
  const deliveryStatus = deliveryInfo?.delivery_status || order.delivery_status || "pending";
  const actualDeliveryDate = deliveryInfo?.actual_delivery_date || order.actual_delivery_date;
  const deliveredByName = deliveryInfo?.delivered_by_name;
  const isDelivered = deliveryStatus === "delivered";

  return (
    <div className="max-w-2xl mx-auto">
      {/* Success banner on new order */}
      {justOrdered && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-800 rounded-xl px-4 py-3 mb-6">
          <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-sm">Order placed successfully!</p>
            <p className="text-xs mt-0.5 text-green-700">Your order is being processed. You can raise a support ticket if anything goes wrong.</p>
          </div>
          <Link to="/shop" className="flex items-center gap-1 text-xs font-medium text-green-700 hover:underline shrink-0">
            <Store className="h-3.5 w-3.5" /> Shop more
          </Link>
        </div>
      )}

      <div className="mb-6">
        <Link to="/orders" className="flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 mb-4">
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Order #{order.id}</h1>
            <p className="text-gray-500 text-sm mt-1">{order.description}</p>
          </div>
          <Badge value={order.status} />
        </div>
      </div>

      {/* Tracking Timeline Card */}
      <div className={`card mb-4 ${isDelivered ? "border-green-200 bg-green-50/30" : "border-blue-200 bg-blue-50/40"}`}>
        <div className="flex items-center gap-2 mb-4">
          <Truck className={`h-5 w-5 ${isDelivered ? "text-green-600" : "text-blue-600"}`} />
          <h2 className="font-semibold text-gray-900">Order Tracking</h2>
        </div>

        <TrackingTimeline
          deliveryStatus={deliveryStatus}
          actualDeliveryDate={actualDeliveryDate}
          estimatedDeliveryDate={edd}
          deliveredByName={deliveredByName}
        />

        {/* EDD line (only if not delivered) */}
        {!isDelivered && (
          <div className="mt-4 pt-4 border-t border-blue-100 flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
            {edd ? (
              <span className="font-bold text-blue-800">Estimated Delivery: {formatLongDate(edd)}</span>
            ) : (
              <span className="text-gray-500">Delivery date will be updated soon.</span>
            )}
          </div>
        )}

        {note && (
          <div className={`mt-3 pt-3 border-t ${isDelivered ? "border-green-100" : "border-blue-100"} flex items-start gap-2 text-sm text-gray-700`}>
            <MessageSquare className={`h-4 w-4 ${isDelivered ? "text-green-600" : "text-blue-600"} mt-0.5 shrink-0`} />
            <div>
              <span className="font-medium text-gray-900">Delivery Note: </span>
              {note}
            </div>
          </div>
        )}
      </div>

      {/* Order info */}
      <div className="card mb-4">
        <h2 className="font-semibold text-gray-900 mb-4">Order Details</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Order ID</dt>
            <dd className="font-medium mt-0.5">#{order.id}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Order Date</dt>
            <dd className="font-medium mt-0.5">{formatDate(order.created_at)}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Category</dt>
            <dd className="font-medium mt-0.5">{order.category}</dd>
          </div>
          <div>
            <dt className="text-gray-500">{isDelivered ? "Actual Delivery" : "Delivery Status"}</dt>
            <dd className="font-medium mt-0.5">
              {isDelivered && actualDeliveryDate ? formatDate(actualDeliveryDate) : (
                <span className="capitalize">{deliveryStatus.replace(/_/g, " ")}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Total Amount</dt>
            <dd className="font-bold text-lg mt-0.5">{formatCurrency(order.total_amount)}</dd>
          </div>
          {edd && !isDelivered && (
            <div>
              <dt className="text-gray-500">Estimated Delivery</dt>
              <dd className="font-medium mt-0.5">{formatLongDate(edd)}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Items */}
      {order.items?.length > 0 && (
        <div className="card mb-4">
          <h2 className="font-semibold text-gray-900 mb-4">Items</h2>
          <div className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-gray-900">{item.name}</p>
                  <p className="text-gray-500">Qty: {item.quantity}</p>
                </div>
                <p className="font-semibold">{formatCurrency(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 pt-3 mt-1 flex justify-between font-semibold">
            <span>Total</span>
            <span>{formatCurrency(order.total_amount)}</span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-3">Need Help?</h2>
        <p className="text-sm text-gray-500 mb-4">
          Having an issue with this order? Our AI support agent can help with delivery updates, refunds, and more.
        </p>
        <Link to={`/tickets/new?order_id=${order.id}`} className="btn-primary inline-flex items-center gap-2">
          <Plus className="h-4 w-4" /> Create Support Ticket
        </Link>
      </div>
    </div>
  );
}
