import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function CartPage() {
  const { items, total, removeFromCart } = useCart();

  if (!items.length) {
    return (
      <div className="card p-6">
        <p>Your cart is empty.</p>
        <Link to="/products" className="btn-primary mt-3 inline-block">Browse products</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item._id} className="card flex items-center justify-between p-4">
          <div>
            <p className="font-semibold">{item.name}</p>
            <p className="text-sm text-black/70">Qty: {item.quantity}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
            <button className="text-xs text-red-600" onClick={() => removeFromCart(item._id)}>Remove</button>
          </div>
        </div>
      ))}

      <div className="card p-4">
        <p className="text-lg font-bold">Total: ${total.toFixed(2)}</p>
        <Link to="/checkout" className="btn-primary mt-3 inline-block">Proceed to checkout</Link>
      </div>
    </div>
  );
}
