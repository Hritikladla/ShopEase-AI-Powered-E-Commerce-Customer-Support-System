import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { ordersApi } from "../utils/api";
import { PageHeader, ErrorMsg, Spinner } from "../components/ui";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";

export default function CartPage() {
  const { items, updateQty, removeFromCart, clearCart, totalItems, totalPrice } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setError("");
    setLoading(true);
    try {
      const description = items.length === 1
        ? items[0].name
        : `${items[0].name} + ${items.length - 1} more item${items.length > 2 ? "s" : ""}`;

      // Determine dominant category
      const catCounts = {};
      items.forEach((i) => { catCounts[i.category] = (catCounts[i.category] || 0) + i.qty; });
      const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0][0];

      const payload = {
        description,
        category: topCategory,
        status: "processing",
        total_amount: parseFloat(totalPrice.toFixed(2)),
        items: items.map((i) => ({
          name: i.name,
          quantity: i.qty,
          price: i.price,
          category: i.category,
        })),
      };

      const { data } = await ordersApi.create(payload);
      clearCart();
      navigate(`/orders/${data.id}`, { state: { justOrdered: true } });
    } catch (err) {
      setError(err.response?.data?.detail || "Checkout failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <ShoppingBag className="h-16 w-16 text-gray-200 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-700 mb-2">Your cart is empty</h2>
        <p className="text-gray-400 mb-6">Add some products from the shop to get started.</p>
        <Link to="/shop" className="btn-primary inline-flex items-center gap-2">
          Go to Shop <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Your Cart" subtitle={`${totalItems} item${totalItems !== 1 ? "s" : ""}`} />

      <div className="space-y-3 mb-6">
        {items.map((item) => (
          <div key={item.id} className="card flex items-center gap-4">
            <div className="text-3xl">{item.emoji}</div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 truncate">{item.name}</p>
              <p className="text-xs text-gray-500">{item.category}</p>
              <p className="text-sm font-medium text-gray-700 mt-0.5">
                ₹{item.price.toLocaleString("en-IN")} × {item.qty} ={" "}
                <span className="font-bold">₹{(item.price * item.qty).toLocaleString("en-IN")}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateQty(item.id, item.qty - 1)}
                className="h-7 w-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-6 text-center font-medium text-sm">{item.qty}</span>
              <button
                onClick={() => updateQty(item.id, item.qty + 1)}
                className="h-7 w-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <button
              onClick={() => removeFromCart(item.id)}
              className="text-red-400 hover:text-red-600 transition-colors ml-2"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Order summary */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Order Summary</h2>
        <div className="space-y-2 text-sm">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between text-gray-600">
              <span>{item.name} × {item.qty}</span>
              <span>₹{(item.price * item.qty).toLocaleString("en-IN")}</span>
            </div>
          ))}
          <div className="border-t border-gray-100 pt-2 mt-2 flex justify-between font-bold text-gray-900 text-base">
            <span>Total</span>
            <span>₹{totalPrice.toLocaleString("en-IN")}</span>
          </div>
        </div>

        <ErrorMsg message={error} />

        <div className="flex gap-3 mt-4">
          <Link to="/shop" className="btn-secondary flex-1 text-center">
            Continue Shopping
          </Link>
          <button
            onClick={handleCheckout}
            disabled={loading}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {loading ? <Spinner className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            Place Order
          </button>
        </div>
      </div>
    </div>
  );
}
