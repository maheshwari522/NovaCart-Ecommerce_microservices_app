import { Link, NavLink } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();

  return (
    <header className="sticky top-0 z-20 border-b border-black/10 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-pine">NovaCart</Link>
        <nav className="hidden gap-5 text-sm md:flex">
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/orders">Orders</NavLink>
          <NavLink to="/admin/products">Admin</NavLink>
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/cart" className="relative">
            <ShoppingCart size={18} />
            <span className="absolute -right-2 -top-2 rounded-full bg-ember px-1.5 text-[10px] text-white">
              {items.length}
            </span>
          </Link>
          {user ? (
            <>
              <Link to="/profile">{user.name}</Link>
              <button onClick={logout}>Logout</button>
            </>
          ) : (
            <Link to="/login">Login</Link>
          )}
        </div>
      </div>
    </header>
  );
}
