import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ordersApi } from "../utils/api";
import { ErrorMsg, Spinner, PageHeader } from "../components/ui";
import { Plus, Trash2, ShoppingCart } from "lucide-react";

const CATEGORIES = ["Electronics", "Clothing", "Books", "Home & Kitchen", "Sports", "Beauty", "Toys", "Grocery", "Other"];
const STATUSES = [
  { value: "delivered", label: "Delivered" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
];

const emptyItem = () => ({ name: "", quantity: 1, price: "", category: "" });

export default function PlaceOrderPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    description: "",
    category: "Electronics",
    status: "delivered",
  });
  const [items, setItems] = useState([emptyItem()]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleForm = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleItem = (i, e) => {
    const updated = [...items];
    updated[i] = { ...updated[i], [e.target.name]: e.target.value };
    setItems(updated);
  };

  const addItem = () => setItems([...items, emptyItem()]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));

  const totalAmount = items.reduce((sum, it) => {
    const qty = parseInt(it.quantity) || 0;
    const price = parseFloat(it.price) || 0;
    return sum + qty * price;
  }, 0);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (items.some((it) => !it.name || !it.price || parseFloat(it.price) <= 0)) {
      setError("All items need a name and a valid price.");
      return;
    }
    if (totalAmount <= 0) {
      setError("Order total must be greater than 0.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        description: form.description || items.map((i) => i.name).join(", "),
        category: form.category,
        status: form.status,
        total_amount: parseFloat(totalAmount.toFixed(2)),
        items: items.map((it) => ({
          name: it.name,
          quantity: parseInt(it.quantity) || 1,
          price: parseFloat(it.price),
          category: it.category || form.category,
        })),
      };
      const { data } = await ordersApi.create(payload);
      navigate(`/orders/${data.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader title="Place an Order" subtitle="Add items to simulate a purchase" />

      <form onSubmit={submit} className="space-y-6">
        {/* Order meta */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-900">Order Details</h2>
          <div>
            <label className="label">Description (optional)</label>
            <input
              name="description" value={form.description} onChange={handleForm}
              className="input" placeholder="e.g. Birthday gift package"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category</label>
              <select name="category" value={form.category} onChange={handleForm} className="input">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select name="status" value={form.status} onChange={handleForm} className="input">
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Items</h2>
            <button type="button" onClick={addItem} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
              <Plus className="h-4 w-4" /> Add Item
            </button>
          </div>

          {items.map((item, i) => (
            <div key={i} className="flex gap-2 items-start border border-gray-100 rounded-lg p-3 bg-gray-50">
              <div className="flex-1 grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <input
                    name="name" value={item.name} onChange={(e) => handleItem(i, e)}
                    className="input text-sm" placeholder="Item name *" required
                  />
                </div>
                <div>
                  <input
                    name="price" type="number" min="1" step="0.01" value={item.price}
                    onChange={(e) => handleItem(i, e)}
                    className="input text-sm" placeholder="Price (₹) *" required
                  />
                </div>
                <div>
                  <input
                    name="quantity" type="number" min="1" value={item.quantity}
                    onChange={(e) => handleItem(i, e)}
                    className="input text-sm" placeholder="Qty"
                  />
                </div>
              </div>
              {items.length > 1 && (
                <button type="button" onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 mt-2">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}

          <div className="flex justify-end">
            <p className="text-sm text-gray-500">
              Total:{" "}
              <span className="font-bold text-gray-900 text-base">
                ₹{totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </p>
          </div>
        </div>

        <ErrorMsg message={error} />

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => navigate("/orders")} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
            {loading ? <Spinner className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            Place Order
          </button>
        </div>
      </form>
    </div>
  );
}
