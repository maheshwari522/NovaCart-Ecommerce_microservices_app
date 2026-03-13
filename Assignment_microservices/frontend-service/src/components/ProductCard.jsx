import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }) {
  const { addToCart } = useCart();

  return (
    <div className="card p-4">
      <img
        src={product.imageUrl || "https://placehold.co/400x300?text=Product"}
        alt={product.name}
        className="h-40 w-full rounded-xl object-cover"
      />
      <div className="mt-3 flex items-center justify-between">
        <p className="text-sm font-semibold">{product.name}</p>
        <span className="rounded-full bg-pine/10 px-2 py-0.5 text-xs">{product.category}</span>
      </div>
      <p className="mt-1 text-sm text-black/70 line-clamp-2">{product.description}</p>
      <div className="mt-3 flex items-center justify-between">
        <p className="font-bold">${product.price?.toFixed(2)}</p>
        <span className="text-xs text-black/70">Rating {product.rating || 0}/5</span>
      </div>
      <div className="mt-3 flex gap-2">
        <Link to={`/products/${product._id}`} className="rounded-xl border border-black/10 px-3 py-1.5 text-xs">
          View
        </Link>
        <button className="btn-primary text-xs" onClick={() => addToCart(product)}>
          Add to Cart
        </button>
      </div>
    </div>
  );
}
