import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { productApi } from "../api/client";

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState({ loading: true, items: [], error: "" });

  const category = searchParams.get("category") || "";
  const q = searchParams.get("q") || "";

  useEffect(() => {
    const fetchProducts = async () => {
      setState((s) => ({ ...s, loading: true, error: "" }));
      try {
        const res = await productApi.get("/products", { params: { category, q } });
        setState({ loading: false, items: res.data.items || [], error: "" });
      } catch (_err) {
        setState({ loading: false, items: [], error: "Could not load products" });
      }
    };
    fetchProducts();
  }, [category, q]);

  return (
    <section>
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <input
          className="input"
          value={q}
          onChange={(e) => setSearchParams({ q: e.target.value, category })}
          placeholder="Search products"
        />
        <select
          className="input md:max-w-xs"
          value={category}
          onChange={(e) => setSearchParams({ category: e.target.value, q })}
        >
          <option value="">All categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Fashion">Fashion</option>
          <option value="Home">Home</option>
          <option value="Sports">Sports</option>
        </select>
      </div>

      {state.loading && <p>Loading products...</p>}
      {state.error && <p className="text-red-600">{state.error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.items.map((item) => (
          <ProductCard key={item._id} product={item} />
        ))}
      </div>
    </section>
  );
}
