"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, Menu, X } from "lucide-react";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/catalogue", label: "Catalogue" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export default function PublicHeader({
  cartCount = 0,
  onOpenCart,
}: {
  cartCount?: number;
  onOpenCart?: () => void;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/images/logo-light-woods.jpg"
            alt="Logo Light Woods"
            className="w-11 h-11 rounded-full object-cover border border-wood-100"
          />
          <div>
            <span className="text-base font-extrabold tracking-tight text-wood-950 block leading-none">
              LIGHT WOODS
            </span>
            <span className="text-[11px] font-semibold text-forest-700">
              Bois de Construction
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`py-1 transition ${
                  active
                    ? "text-forest-700 border-b-2 border-forest-700"
                    : "text-neutral-700 hover:text-forest-700"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {onOpenCart ? (
            <button
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-neutral-300 text-neutral-900 text-xs font-semibold uppercase tracking-wide hover:bg-forest-50 transition cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-forest-700" />
              <span className="hidden sm:inline">Panier</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-wood-500 text-wood-950">
                  {cartCount}
                </span>
              )}
            </button>
          ) : (
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-neutral-300 text-neutral-900 text-xs font-semibold uppercase tracking-wide hover:bg-forest-50 transition"
            >
              <ShoppingCart className="w-4 h-4 text-forest-700" />
              <span className="hidden sm:inline">Commander</span>
            </Link>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-neutral-800 cursor-pointer"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-3 space-y-2 text-sm">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block py-1.5 font-semibold text-neutral-800"
          >
            Accueil
          </Link>
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`block py-1.5 font-semibold ${
                pathname === link.href ? "text-forest-700" : "text-neutral-800"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
