import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "" });

  const onSubmit = async (e) => {
    e.preventDefault();
    const res = await login(form);
    if (!res.ok) return setError(res.error);
    navigate("/");
  };

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-md space-y-3 p-6">
      <h1 className="text-2xl font-bold">Login</h1>
      <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <input className="input" type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn-primary" disabled={loading}>{loading ? "Signing in..." : "Login"}</button>
      <p className="text-sm">No account? <Link className="text-ember" to="/signup">Create one</Link></p>
    </form>
  );
}
