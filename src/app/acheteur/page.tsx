"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { formatCurrency, formatDate } from "@/lib/format";

interface BuyerOrder {
  id: string;
  reference: string;
  totalAmount: number;
  commissionRate: number;
  commissionAmount: number;
  sellerNetAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  deliveryAddress: string;
  deliveryCity: string;
  createdAt: string;
  shop: { tradeName: string; status: string };
  items: { id: string; quantity: number; unitPrice: number; listing: { title: string; unit: string } }[];
}

export default function AcheteurPage() {
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/marketplace/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-wood-950">Espace Acheteur — Mes Commandes</h1>
            <p className="text-sm text-neutral-600">
              Historique de vos commandes sur la marketplace Light Woods et suivi des paiements.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="px-4 py-2 bg-forest-700 text-white text-xs font-bold uppercase"
          >
            Parcourir la marketplace
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Chargement de vos commandes...</p>
        ) : orders.length === 0 ? (
          <div className="p-10 border border-neutral-200 text-center space-y-3">
            <p className="text-sm text-neutral-600">Vous n&apos;avez pas encore passé de commande.</p>
            <Link
              href="/marketplace"
              className="inline-block px-5 py-2 bg-forest-700 text-white text-xs font-bold uppercase"
            >
              Découvrir les vendeurs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <div key={o.id} className="border border-neutral-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                  <div>
                    <span className="font-mono font-bold text-sm text-wood-950">{o.reference}</span>
                    <span className="ml-3 text-xs text-neutral-500">{formatDate(o.createdAt)}</span>
                    <p className="text-xs text-forest-800 font-semibold mt-0.5">
                      Vendeur : {o.shop.tradeName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="px-2.5 py-1 bg-wood-100 text-wood-900">{o.paymentStatus}</span>
                    <span className="px-2.5 py-1 bg-forest-100 text-forest-900">{o.orderStatus}</span>
                  </div>
                </div>

                <div className="text-xs text-neutral-700 space-y-1">
                  {o.items.map((i) => (
                    <p key={i.id}>
                      • {i.listing.title} — <strong>{i.quantity}</strong> × {formatCurrency(i.unitPrice)}
                    </p>
                  ))}
                  <p className="text-neutral-500 pt-1">
                    Livraison : {o.deliveryAddress}, {o.deliveryCity} • Mode : {o.paymentMethod}
                  </p>
                </div>

                <div className="pt-2 border-t border-neutral-100 flex justify-between text-sm font-bold">
                  <span>Total commande</span>
                  <span className="text-forest-800">{formatCurrency(o.totalAmount)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
