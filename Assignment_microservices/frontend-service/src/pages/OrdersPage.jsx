import { useEffect, useState } from "react";
import { orderApi } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function OrdersPage() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, items: [], error: "" });

  useEffect(() => {
    if (!user) {
      setState({ loading: false, items: [], error: "Please login to view orders." });
      return;
    }

    orderApi
      .get("/orders/my")
      .then((res) => setState({ loading: false, items: res.data, error: "" }))
      .catch(() => setState({ loading: false, items: [], error: "Could not fetch orders" }));
  }, [user]);

  if (state.loading) return <p>Loading orders...</p>;
  if (state.error) return <p className="text-red-600">{state.error}</p>;

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Order History</h1>
      {state.items.map((order) => (
        <div key={order.id} className="card p-4">
          <p className="font-semibold">Order #{order.id}</p>
          <p className="text-sm">Status: {order.status}</p>
          <p className="text-sm">Total: ${Number(order.total_amount).toFixed(2)}</p>
        </div>
      ))}
      {!state.items.length ? <p className="text-black/70">No orders yet.</p> : null}
    </div>
  );
}
