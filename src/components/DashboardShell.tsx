"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Truck,
  Package,
  Boxes,
  ShoppingBag,
  ClipboardList,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Search,
  Bell,
  Store,
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/format";

interface UserInfo {
  name: string;
  email: string;
  role: string;
}

const MAIN_MENU = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/dashboard/marketplace", label: "Marketplace B2B", icon: Store },
  { href: "/dashboard/produits", label: "Produits bois", icon: Package },
  { href: "/dashboard/ventes", label: "Ventes & Devis", icon: ShoppingBag },
  { href: "/dashboard/clients", label: "Clients", icon: Users },
  { href: "/dashboard/fournisseurs", label: "Fournisseurs", icon: Truck },
];

const OPS_MENU = [
  { href: "/dashboard/stocks", label: "Stocks & Dépôts", icon: Boxes },
  { href: "/dashboard/achats", label: "Achats fournisseurs", icon: ClipboardList },
  { href: "/dashboard/tresorerie", label: "Trésorerie", icon: Wallet },
  { href: "/dashboard/rapports", label: "Rapports & Exports", icon: BarChart3 },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Tableau de bord",
  "/dashboard/produits": "Produits bois",
  "/dashboard/ventes": "Ventes & Devis",
  "/dashboard/clients": "Clients",
  "/dashboard/fournisseurs": "Fournisseurs",
  "/dashboard/stocks": "Stocks & Dépôts",
  "/dashboard/achats": "Achats fournisseurs",
  "/dashboard/tresorerie": "Trésorerie",
  "/dashboard/rapports": "Rapports & Exports",
  "/dashboard/parametres": "Paramètres",
};

export default function DashboardShell({
  user,
  children,
}: {
  user: UserInfo;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/connexion");
    router.refresh();
  };

  const currentTitle = PAGE_TITLES[pathname] || "Tableau de bord";

  const renderNavLink = (item: { href: string; label: string; icon: React.ElementType }) => {
    const Icon = item.icon;
    const active =
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition border ${
          active
            ? "bg-white border-neutral-200 border-l-2 border-l-forest-700 text-neutral-950 font-semibold shadow-2xs"
            : "border-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${active ? "text-forest-700" : "text-neutral-500"}`} />
        <span>{item.label}</span>
      </Link>
    );
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#FAFAFB] border-r border-neutral-200 text-neutral-800">
      {/* Header Entreprise */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-neutral-200 bg-white">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <img
            src="/images/logo-light-woods.jpg"
            alt="Logo Light Woods"
            className="w-8 h-8 object-cover border border-neutral-200"
          />
          <div>
            <span className="font-bold text-xs text-neutral-950 block leading-none">
              Light Woods SARL
            </span>
            <span className="text-[10px] text-neutral-500">Kinshasa • ERP Bois</span>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-neutral-500 hover:text-neutral-900 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Barre de recherche rapide */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="w-full pl-8 pr-10 py-1.5 bg-white border border-neutral-200 text-xs text-neutral-800 focus:outline-none focus:border-forest-700"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400 font-mono">
            ⌘K
          </span>
        </div>
      </div>

      {/* Menus groupés */}
      <nav className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
        <div>
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Menu principal
          </p>
          <div className="space-y-0.5">{MAIN_MENU.map(renderNavLink)}</div>
        </div>

        <div>
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Opérations
          </p>
          <div className="space-y-0.5">{OPS_MENU.map(renderNavLink)}</div>
        </div>

        <div>
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Système
          </p>
          <div className="space-y-0.5">
            {renderNavLink({ href: "/dashboard/parametres", label: "Paramètres", icon: Settings })}
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 transition"
            >
              <ExternalLink className="w-4 h-4 text-neutral-500" />
              <span>Site vitrine</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Profil utilisateur & Déconnexion */}
      <div className="p-3 border-t border-neutral-200 bg-white space-y-2">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 bg-[#FAFAFB] border border-neutral-200">
          <div className="min-w-0">
            <p className="text-xs font-bold text-neutral-950 truncate">{user.name}</p>
            <p className="text-[10px] text-forest-700 font-semibold">
              {ROLE_LABELS[user.role] || user.role}
            </p>
          </div>
          <button
            onClick={handleLogout}
            title="Déconnexion"
            className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-white text-neutral-900">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Sidebar Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-60 h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Top bar épurée fidèle à la maquette */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 border border-neutral-200 text-neutral-700 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h2 className="text-base font-bold text-neutral-950">{currentTitle}</h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              title="Notifications"
              className="p-2 border border-neutral-200 text-neutral-600 hover:bg-neutral-50 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 border border-neutral-200 bg-[#FAFAFB] text-xs">
              <span className="w-5 h-5 bg-forest-700 text-white font-bold flex items-center justify-center text-[10px]">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="font-semibold text-neutral-900">{user.name}</span>
            </div>
            <Link
              href="/dashboard/ventes"
              className="px-3 py-1.5 border border-neutral-200 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
            >
              + Vente rapide
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
