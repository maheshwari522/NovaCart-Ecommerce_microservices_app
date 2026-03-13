import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { productApi } from "../api/client";
import { useCart } from "../context/CartContext";

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    productApi
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch(() => setError("Product not found"));
  }, [id]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!product) return <p>Loading...</p>;

  return (
    <div className="card grid gap-6 p-6 md:grid-cols-2">
      <img src={product.imageUrl || "https://placehold.co/600x450?text=Product"} alt={product.name} className="w-full rounded-xl" />
      <div>
        <p className="text-xs uppercase text-black/60">{product.category}</p>
        <h1 className="text-3xl font-black">{product.name}</h1>
        <p className="mt-2 text-black/70">{product.description}</p>
        <p className="mt-4 text-2xl font-bold">${product.price?.toFixed(2)}</p>
        <p className="mt-1 text-sm">Stock: {product.stock}</p>
        <button className="btn-primary mt-5" onClick={() => addToCart(product)}>Add to cart</button>
      </div>
    </div>
  );
}
