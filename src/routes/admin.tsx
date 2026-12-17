import { STORE } from "@/config/store";
import { createFileRoute, Outlet, Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAdmin } from "@/lib/use-admin";
import { supabase } from "@/integrations/supabase/client";
import {
  LogOut,
  Package,
  ShoppingBag,
  Users,
  Settings,
  Plug,
  History,
  Megaphone,
  BarChart3,
  Layers,
  Star,
} from "lucide-react";
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `Admin — ${STORE.name}` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const state = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const isLoginPage = location.pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) return;
    if (state.status === "anonymous") navigate({ to: "/admin/login" });
  }, [state.status, isLoginPage, navigate]);

  if (isLoginPage) {
    return (
      <div dir="ltr">
        <Outlet />
      </div>
    );
  }

  if (state.status === "loading" || state.status === "anonymous") {
    return (
      <div className="min-h-[60vh] grid place-items-center text-sm text-obsidian/70">Loading…</div>
    );
  }

  if (state.status === "not-admin") {
    return (
      <div className="min-h-[60vh] grid place-items-center px-4 text-center" dir="ltr">
        <div className="max-w-md space-y-4">
          <h1 className="font-serif text-2xl">Access denied</h1>
          <p className="text-sm text-obsidian/60">Your account does not have admin privileges.</p>
          <button
            onClick={() => supabase.auth.signOut()}
            className="bg-obsidian text-sand px-6 py-2 text-xs uppercase tracking-widest"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div dir="ltr" className="min-h-screen bg-sand text-obsidian">
      <header className="border-b border-obsidian/10 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/admin" className="font-serif text-lg text-obsidian">
            Admin · <span className="text-gold">{STORE.name}</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              to="/admin"
              activeOptions={{ exact: true }}
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Orders
            </Link>
            <Link
              to="/admin/products"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Package className="w-3.5 h-3.5" /> Products
            </Link>
            <Link
              to="/admin/reviews"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Star className="w-3.5 h-3.5" /> Reviews
            </Link>
            <Link
              to="/admin/marketing"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Megaphone className="w-3.5 h-3.5" /> Marketing
            </Link>
            <Link
              to="/admin/crm"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <BarChart3 className="w-3.5 h-3.5" /> CRM
            </Link>
            <Link
              to="/admin/customers"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Users className="w-3.5 h-3.5" /> Customers
            </Link>
            <Link
              to="/admin/segments"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Layers className="w-3.5 h-3.5" /> Segments
            </Link>
            <Link
              to="/admin/inventory"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <History className="w-3.5 h-3.5" /> Inventory
            </Link>
            <Link
              to="/admin/admins"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Users className="w-3.5 h-3.5" /> Admins
            </Link>
            <Link
              to="/admin/mcp"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Plug className="w-3.5 h-3.5" /> MCP
            </Link>
            <Link
              to="/admin/settings"
              activeProps={{ className: "bg-obsidian text-sand" }}
              className="px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:text-gold"
            >
              <Settings className="w-3.5 h-3.5" /> Settings
            </Link>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/admin/login" });
              }}
              className="ms-2 px-3 py-2 text-xs uppercase tracking-widest text-obsidian/70 hover:text-gold-ink flex items-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
