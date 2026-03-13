import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { orderApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: false, error: "" });

  const handleCheckout = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    setState({ loading: true, error: "" });
    try {
      await orderApi.post("/orders", {
        items: items.map((item) => ({
          product_id: item._id,
          product_name: item.name,
          unit_price: item.price,
          quantity: item.quantity,
        })),
        shipping_address: {
          line1: "123 Demo Street",
          city: "San Francisco",
          state: "CA",
          postal_code: "94105",
          country: "USA",
        },
      });
      clearCart();
      navigate("/orders");
    } catch (err) {
      setState({ loading: false, error: err?.response?.data?.error || "Checkout failed" });
    }
  };

  return (
    <div className="card p-6">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <p className="mt-2 text-black/70">This phase uses a simplified checkout payload with mock address values.</p>
      <p className="mt-4 text-lg font-bold">Order total: ${total.toFixed(2)}</p>
      {state.error && <p className="mt-2 text-red-600">{state.error}</p>}
      <button disabled={state.loading || !items.length} onClick={handleCheckout} className="btn-primary mt-4">
        {state.loading ? "Placing order..." : "Place order"}
      </button>
    </div>
  );
}
