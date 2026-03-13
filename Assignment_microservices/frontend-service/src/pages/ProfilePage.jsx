import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { userApi } from "../api/client";

export default function ProfilePage() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    if (!user) return;
    userApi.get("/users/me/addresses").then((res) => setAddresses(res.data)).catch(() => setAddresses([]));
  }, [user]);

  if (!user) return <p>Please login to view profile.</p>;

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="mt-2">Name: {user.name}</p>
        <p>Email: {user.email}</p>
      </div>
      <div className="card p-5">
        <h2 className="text-xl font-semibold">Saved Addresses</h2>
        {!addresses.length ? <p className="mt-2 text-sm text-black/70">No addresses yet.</p> : null}
        <div className="mt-3 space-y-2">
          {addresses.map((address) => (
            <div key={address.id} className="rounded-xl border border-black/10 p-3 text-sm">
              <p>{address.line1}</p>
              <p>{address.city}, {address.state} {address.postal_code}</p>
              <p>{address.country}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
