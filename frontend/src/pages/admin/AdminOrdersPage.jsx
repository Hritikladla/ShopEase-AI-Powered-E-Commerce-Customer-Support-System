import { useState, useEffect } from "react";
import { adminOrdersApi } from "../../utils/api";
import {
  Spinner,
  Badge,
  ErrorMsg,
  Modal,
  PageHeader,
  EmptyState,
  formatDate,
  formatLongDate,
  formatCurrency,
} from "../../components/ui";
import { Package, Calendar, CheckCircle, Truck, AlertTriangle } from "lucide-react";

const DELIVERY_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
];

function DeliveryStatusBadge({ status }) {
  const map = {
    pending: "bg-gray-100 text-gray-700",
    processing: "bg-yellow-100 text-yellow-800",
    shipped: "bg-blue-100 text-blue-800",
    out_for_delivery: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
  };
  const label = status ? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Pending";
  const cls = map[status] || "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // EDD modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [eddDate, setEddDate] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  // Status modal state
  const [statusOrder, setStatusOrder] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");

  // Mark as Delivered confirm modal
  const [confirmOrder, setConfirmOrder] = useState(null);
  const [marking, setMarking] = useState(false);
  const [confirmError, setConfirmError] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  const loadOrders = () => {
    setLoading(true);
    adminOrdersApi
      .list()
      .then((res) => setOrders(res.data))
      .catch(() => setError("Failed to load customer orders."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  /* ── EDD Modal ─────────────────────────────────────────── */
  const openEddModal = (order) => {
    setSelectedOrder(order);
    setEddDate(order.estimated_delivery_date ? order.estimated_delivery_date.slice(0, 10) : "");
    setDeliveryNote(order.delivery_note || "");
    setModalError("");
  };
  const closeEddModal = () => { setSelectedOrder(null); setModalError(""); };

  const handleSaveEdd = async (e) => {
    e.preventDefault();
    setModalError("");
    if (!eddDate) { setModalError("Please select an estimated delivery date."); return; }
    setSaving(true);
    try {
      const { data } = await adminOrdersApi.updateDeliveryDate(selectedOrder.id, {
        estimated_delivery_date: eddDate,
        delivery_note: deliveryNote.trim() || null,
      });
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      setSuccessMsg(`Estimated delivery date for Order #${data.id} updated to ${formatLongDate(data.estimated_delivery_date)}.`);
      closeEddModal();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setModalError(typeof detail === "string" ? detail : Array.isArray(detail) ? detail[0]?.msg || "Invalid delivery date." : "Failed to update delivery date.");
    } finally { setSaving(false); }
  };

  /* ── Status Modal ───────────────────────────────────────── */
  const openStatusModal = (order) => {
    setStatusOrder(order);
    setNewStatus(order.delivery_status || "pending");
    setStatusError("");
  };
  const closeStatusModal = () => { setStatusOrder(null); setStatusError(""); };

  const handleSaveStatus = async () => {
    setStatusError("");
    setSavingStatus(true);
    try {
      const { data } = await adminOrdersApi.updateDeliveryStatus(statusOrder.id, { delivery_status: newStatus });
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      setSuccessMsg(`Delivery status for Order #${data.id} updated to "${newStatus.replace(/_/g, " ")}".`);
      closeStatusModal();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setStatusError(typeof detail === "string" ? detail : "Failed to update status.");
    } finally { setSavingStatus(false); }
  };

  /* ── Mark as Delivered ──────────────────────────────────── */
  const openConfirmModal = (order) => { setConfirmOrder(order); setConfirmError(""); };
  const closeConfirmModal = () => { setConfirmOrder(null); setConfirmError(""); };

  const handleMarkDelivered = async () => {
    setConfirmError("");
    setMarking(true);
    try {
      const { data } = await adminOrdersApi.markDelivered(confirmOrder.id);
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      setSuccessMsg(`Order #${data.id} has been marked as DELIVERED successfully!`);
      closeConfirmModal();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setConfirmError(typeof detail === "string" ? detail : "Failed to mark as delivered.");
    } finally { setMarking(false); }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;
  }

  return (
    <div>
      <PageHeader
        title="Customer Orders & Delivery Management"
        subtitle={`${orders.length} order${orders.length !== 1 ? "s" : ""} total`}
      />

      {successMsg && (
        <div className="flex items-center justify-between bg-green-50 border border-green-200 text-green-800 rounded-xl px-4 py-3 mb-6 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg("")} className="text-green-600 hover:underline text-xs font-medium">
            Dismiss
          </button>
        </div>
      )}

      <ErrorMsg message={error} />

      {orders.length === 0 ? (
        <div className="card">
          <EmptyState icon={Package} title="No customer orders yet" description="Orders placed by customers will appear here." />
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-200 bg-gray-50">
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Products</th>
                <th className="py-3 px-4 font-medium">Order Date</th>
                <th className="py-3 px-4 font-medium">Delivery Status</th>
                <th className="py-3 px-4 font-medium">Estimated Delivery</th>
                <th className="py-3 px-4 font-medium">Actual Delivery</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => {
                const hasEdd = Boolean(order.estimated_delivery_date);
                const isDelivered = order.delivery_status === "delivered";
                const productList =
                  order.items?.length > 0
                    ? order.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")
                    : order.description || "—";
                return (
                  <tr key={order.id} className={`hover:bg-gray-50 ${isDelivered ? "bg-green-50/30" : ""}`}>
                    <td className="py-3 px-4 font-semibold text-gray-900">
                      #{order.id}
                      <div className="text-xs font-normal text-gray-500">{formatCurrency(order.total_amount)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-gray-900">{order.customer_name || `Customer #${order.customer_id}`}</p>
                      {order.customer_email && <p className="text-xs text-gray-500">{order.customer_email}</p>}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-gray-700 truncate" title={productList}>{productList}</p>
                    </td>
                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{formatDate(order.created_at)}</td>
                    <td className="py-3 px-4">
                      <DeliveryStatusBadge status={order.delivery_status || "pending"} />
                    </td>
                    <td className="py-3 px-4">
                      {hasEdd ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-green-700 font-medium">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatLongDate(order.estimated_delivery_date)}
                          </span>
                          {order.delivery_note && (
                            <p className="text-xs text-gray-500 mt-0.5 max-w-[160px] truncate" title={order.delivery_note}>
                              Note: {order.delivery_note}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Not assigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isDelivered && order.actual_delivery_date ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-green-700 font-medium text-xs">
                            <CheckCircle className="h-3.5 w-3.5" />
                            {formatLongDate(order.actual_delivery_date)}
                          </span>
                          {order.delivered_by_name && (
                            <p className="text-xs text-gray-400 mt-0.5">By: {order.delivered_by_name}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex flex-col gap-1.5 items-end">
                        <button
                          onClick={() => openEddModal(order)}
                          className="btn-secondary text-xs py-1 px-2.5"
                        >
                          {hasEdd ? "Update EDD" : "Set EDD"}
                        </button>
                        {!isDelivered && (
                          <>
                            <button
                              onClick={() => openStatusModal(order)}
                              className="btn-secondary text-xs py-1 px-2.5 flex items-center gap-1"
                            >
                              <Truck className="h-3 w-3" /> Update Status
                            </button>
                            <button
                              onClick={() => openConfirmModal(order)}
                              className="btn-primary text-xs py-1 px-2.5 flex items-center gap-1 bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="h-3 w-3" /> Mark Delivered
                            </button>
                          </>
                        )}
                        {isDelivered && (
                          <span className="inline-flex items-center gap-1 text-green-700 text-xs font-medium">
                            <CheckCircle className="h-3.5 w-3.5" /> Delivered
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Set / Update EDD Modal ──────────────────────────── */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={closeEddModal}
        title={selectedOrder?.estimated_delivery_date ? `Update Delivery Date — Order #${selectedOrder?.id}` : `Set Delivery Date — Order #${selectedOrder?.id}`}
      >
        <form onSubmit={handleSaveEdd} className="space-y-4">
          {selectedOrder && (
            <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600 space-y-1">
              <p><span className="font-medium text-gray-800">Customer:</span> {selectedOrder.customer_name || `#${selectedOrder.customer_id}`}</p>
              <p><span className="font-medium text-gray-800">Order:</span> {selectedOrder.description || `Order #${selectedOrder.id}`}</p>
            </div>
          )}
          <div>
            <label className="label">Estimated Delivery Date *</label>
            <input type="date" required min={todayStr} value={eddDate} onChange={(e) => setEddDate(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Delivery Note (optional)</label>
            <textarea rows={3} maxLength={500} value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} className="input" placeholder="e.g. Shipped via BlueDart Express. Arriving by evening." />
          </div>
          <ErrorMsg message={modalError} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeEddModal} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
              {saving && <Spinner className="h-4 w-4" />} Save Delivery Date
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Update Delivery Status Modal ────────────────────── */}
      <Modal
        open={Boolean(statusOrder)}
        onClose={closeStatusModal}
        title={`Update Delivery Status — Order #${statusOrder?.id}`}
      >
        <div className="space-y-4">
          {statusOrder && (
            <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600 space-y-1">
              <p><span className="font-medium text-gray-800">Customer:</span> {statusOrder.customer_name || `#${statusOrder.customer_id}`}</p>
              <p><span className="font-medium text-gray-800">Current Status:</span> <DeliveryStatusBadge status={statusOrder.delivery_status || "pending"} /></p>
            </div>
          )}
          <div>
            <label className="label">New Delivery Status</label>
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input">
              {DELIVERY_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <ErrorMsg message={statusError} />
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={closeStatusModal} className="btn-secondary">Cancel</button>
            <button onClick={handleSaveStatus} disabled={savingStatus} className="btn-primary flex items-center gap-2">
              {savingStatus && <Spinner className="h-4 w-4" />} Update Status
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Confirm Mark as Delivered Modal ─────────────────── */}
      <Modal
        open={Boolean(confirmOrder)}
        onClose={closeConfirmModal}
        title={`Mark Order #${confirmOrder?.id} as Delivered?`}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-semibold mb-1">This action cannot be undone.</p>
              <p>Marking this order as delivered will set the actual delivery date to <strong>right now</strong> and update the delivery status to <strong>DELIVERED</strong> for the customer.</p>
            </div>
          </div>
          {confirmOrder && (
            <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600 space-y-1">
              <p><span className="font-medium text-gray-800">Order:</span> #{confirmOrder.id} — {confirmOrder.description || "Order"}</p>
              <p><span className="font-medium text-gray-800">Customer:</span> {confirmOrder.customer_name || `#${confirmOrder.customer_id}`}</p>
              <p><span className="font-medium text-gray-800">Amount:</span> {formatCurrency(confirmOrder.total_amount)}</p>
            </div>
          )}
          <ErrorMsg message={confirmError} />
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={closeConfirmModal} className="btn-secondary">Cancel</button>
            <button
              onClick={handleMarkDelivered}
              disabled={marking}
              className="btn-primary flex items-center gap-2 bg-green-600 hover:bg-green-700"
            >
              {marking && <Spinner className="h-4 w-4" />}
              <CheckCircle className="h-4 w-4" /> Yes, Mark as Delivered
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
