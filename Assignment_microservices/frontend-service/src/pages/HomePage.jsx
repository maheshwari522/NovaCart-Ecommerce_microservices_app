import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="card overflow-hidden p-8">
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-pine">Spring Collection</p>
        <h1 className="max-w-xl text-4xl font-black leading-tight">Find premium products for your modern lifestyle.</h1>
        <p className="mt-3 max-w-xl text-black/70">
          Browse curated categories, discover featured picks, and order with a streamlined checkout flow.
        </p>
        <Link to="/products" className="btn-primary mt-5 inline-block">Shop now</Link>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Shop by Category</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {["Electronics", "Fashion", "Home", "Sports"].map((category) => (
            <Link key={category} to={`/products?category=${category}`} className="card p-5 text-center font-semibold">
              {category}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
