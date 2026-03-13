import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function MainLayout() {
  return (
    <div>
      <Navbar />
      <main className="mx-auto min-h-[calc(100vh-60px)] max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
