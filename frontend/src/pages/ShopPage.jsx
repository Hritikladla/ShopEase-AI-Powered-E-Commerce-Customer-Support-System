import { useState } from "react";
import { useCart } from "../context/CartContext";
import { ShoppingCart, Check } from "lucide-react";
import { PageHeader } from "../components/ui";

const PRODUCTS = [
  // Electronics
  { id: 1, name: "Bluetooth Earbuds Pro", price: 1299, category: "Electronics", description: "True wireless, 24hr battery, noise cancellation", emoji: "🎧" },
  { id: 2, name: "SmartWatch Series X", price: 6500, category: "Electronics", description: "AMOLED display, heart rate, GPS, 7-day battery", emoji: "⌚" },
  { id: 3, name: "Mechanical Keyboard TKL", price: 3200, category: "Electronics", description: "Cherry MX switches, RGB backlit, tenkeyless", emoji: "⌨️" },
  { id: 4, name: "Wireless Mouse", price: 899, category: "Electronics", description: "Ergonomic design, 2.4GHz, 12 months battery life", emoji: "🖱️" },
  { id: 5, name: "USB-C Hub 7-in-1", price: 1499, category: "Electronics", description: "HDMI 4K, 3x USB-A, SD card, PD charging", emoji: "🔌" },
  { id: 6, name: "Portable Power Bank 20000mAh", price: 1799, category: "Electronics", description: "Fast charge, dual USB, USB-C, LED indicator", emoji: "🔋" },

  // Clothing
  { id: 7, name: "Classic White Formal Shirt", price: 799, category: "Clothing", description: "100% cotton, slim fit, wrinkle resistant", emoji: "👔" },
  { id: 8, name: "Slim Fit Chinos", price: 1199, category: "Clothing", description: "Stretch fabric, available in 5 colours", emoji: "👖" },
  { id: 9, name: "Casual Hoodie", price: 999, category: "Clothing", description: "Fleece lined, kangaroo pocket, unisex", emoji: "🧥" },
  { id: 10, name: "Running Shoes", price: 2499, category: "Sports", description: "Cushioned sole, breathable mesh, EU 38-46", emoji: "👟" },

  // Books
  { id: 11, name: "Python Crash Course", price: 499, category: "Books", description: "Best-selling beginner Python book, 3rd edition", emoji: "📗" },
  { id: 12, name: "Fluent Python", price: 599, category: "Books", description: "Advanced Python patterns, 2nd edition", emoji: "📘" },
  { id: 13, name: "Clean Code", price: 649, category: "Books", description: "Robert C. Martin — agile software craftsmanship", emoji: "📙" },

  // Home
  { id: 14, name: "Stainless Steel Water Bottle 1L", price: 549, category: "Home & Kitchen", description: "Double wall insulated, keeps cold 24hr / hot 12hr", emoji: "🍶" },
  { id: 15, name: "Air Purifier Compact", price: 4999, category: "Home & Kitchen", description: "HEPA + carbon filter, 300 sq ft, quiet mode", emoji: "💨" },
  { id: 16, name: "Desk Lamp LED", price: 799, category: "Home & Kitchen", description: "Eye-care mode, USB charging port, 5 brightness levels", emoji: "💡" },
];

const CATEGORIES = ["All", "Electronics", "Clothing", "Sports", "Books", "Home & Kitchen"];

export default function ShopPage() {
  const { addToCart, items } = useCart();
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [added, setAdded] = useState({});

  const filtered = PRODUCTS.filter((p) => {
    const matchCat = category === "All" || p.category === category;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleAdd = (product) => {
    addToCart(product);
    setAdded((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => setAdded((prev) => ({ ...prev, [product.id]: false })), 1200);
  };

  const inCart = (id) => items.find((i) => i.id === id)?.qty || 0;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        <div className="flex-1">
          <PageHeader title="Shop" subtitle="Browse and add products to your cart" />
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input max-w-xs"
          placeholder="Search products…"
        />
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 flex-wrap mb-6">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              category === c
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Product grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((product) => (
          <div key={product.id} className="card flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <div className="text-4xl mb-3">{product.emoji}</div>
              <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                {product.category}
              </span>
              <h3 className="font-semibold text-gray-900 mt-2 text-sm leading-snug">{product.name}</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{product.description}</p>
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
              <div>
                <p className="font-bold text-gray-900">₹{product.price.toLocaleString("en-IN")}</p>
                {inCart(product.id) > 0 && (
                  <p className="text-xs text-blue-600">{inCart(product.id)} in cart</p>
                )}
              </div>
              <button
                onClick={() => handleAdd(product)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  added[product.id]
                    ? "bg-green-500 text-white"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {added[product.id] ? (
                  <><Check className="h-3.5 w-3.5" /> Added</>
                ) : (
                  <><ShoppingCart className="h-3.5 w-3.5" /> Add</>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">No products found</p>
          <p className="text-sm mt-1">Try a different search or category</p>
        </div>
      )}
    </div>
  );
}
