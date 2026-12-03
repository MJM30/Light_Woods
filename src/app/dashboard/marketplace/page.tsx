"use client";

import { useEffect, useState, useCallback } from "react";
import { BadgeCheck, Ban, RefreshCw, Percent, AlertTriangle } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";

interface AdminMarketplaceData {
  commissionRate: number;
  kpis: {
    gmv: number;
    totalCommissions: number;
    totalSellerNet: number;
    pendingShops: number;
    unconfirmedCashCount: number;
    openDisputes: number;
  };
  shops: {
    id: string;
    tradeName: string;
    legalName: string;
    city: string;
    country: string;
    verificationInfo: string | null;
    status: string;
    _count: { listings: number; orders: number };
  }[];
  orders: {
    id: string;
    reference: string;
    totalAmount: number;
    commissionRate: number;
    commissionAmount: number;
    sellerNetAmount: number;
    paymentMethod: string;
    paymentStatus: string;
    orderStatus: string;
    createdAt: string;
    buyer: { name: string };
    shop: { tradeName: string };
  }[];
  disputes: {
    id: string;
    reason: string;
    status: string;
    createdAt: string;
    order: { reference: string; totalAmount: number };
    reporter: { name: string };
  }[];
}

export default function AdminMarketplacePage() {
  const [data, setData] = useState<AdminMarketplaceData | null>(null);
  const [tab, setTab] = useState<"boutiques" | "commandes" | "litiges">("boutiques");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [rateInput, setRateInput] = useState("10");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/marketplace");
    if (res.ok) {
      const json = await res.json();
      setData(json);
      setRateInput(String(json.commissionRate ?? 10));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateShopStatus = async (shopId: string, status: string) => {
    if (!confirm(`Passer cette boutique au statut ${status} ?`)) return;
    await fetch("/api/admin/marketplace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_SHOP_STATUS", shopId, status }),
    });
    load();
  };

  const refundOrder = async (orderId: string, ref: string) => {
    if (!confirm(`Rembourser la commande ${ref} et ajuster la commission à 0 $ ?`)) return;
    await fetch("/api/admin/marketplace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REFUND_ORDER", orderId }),
    });
    load();
  };

  const saveCommissionRate = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/admin/marketplace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_COMMISSION_RATE",
        commissionRate: Number(rateInput),
      }),
    });
    alert(`Taux de commission mis à jour à ${rateInput}% (les anciennes commandes conservent leur taux d'origine).`);
    load();
  };

  if (!data) {
    return <p className="text-sm text-neutral-500">Chargement de l&apos;administration marketplace...</p>;
  }

  const filteredOrders = data.orders.filter(
    (o) => paymentFilter === "ALL" || o.paymentStatus === paymentFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-950">Administration Marketplace Light Woods</h1>
          <p className="text-xs text-neutral-500">
            Vérification des vendeurs, suivi des commissions ({data.commissionRate}%), paiements espèces et litiges.
          </p>
        </div>

        <form onSubmit={saveCommissionRate} className="flex items-center gap-2 bg-white border border-neutral-200 px-3 py-1.5 text-xs">
          <Percent className="w-3.5 h-3.5 text-forest-700" />
          <span className="font-semibold">Commission :</span>
          <input
            type="number"
            step="0.5"
            min="0"
            max="50"
            value={rateInput}
            onChange={(e) => setRateInput(e.target.value)}
            className="w-16 px-2 py-1 border border-neutral-300 text-center font-bold"
          />
          <span>%</span>
          <button type="submit" className="px-3 py-1 bg-forest-700 text-white font-bold cursor-pointer">
            Enregistrer
          </button>
        </form>
      </div>

      {/* KPIs Marketplace */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
        <div className="p-4">
          <p className="text-xs text-neutral-500">Volume des ventes (GMV)</p>
          <p className="text-2xl font-bold text-neutral-950 mt-1">{formatCurrency(data.kpis.gmv)}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Commissions Light Woods</p>
          <p className="text-2xl font-bold text-forest-700 mt-1">
            {formatCurrency(data.kpis.totalCommissions)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Montants nets dus vendeurs</p>
          <p className="text-2xl font-bold text-wood-800 mt-1">
            {formatCurrency(data.kpis.totalSellerNet)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-neutral-500">Points d&apos;attention</p>
          <p className="text-xs font-semibold text-amber-800 mt-2">
            {data.kpis.pendingShops} boutique(s) en attente • {data.kpis.unconfirmedCashCount} espèces à encaisser
          </p>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {[
          { id: "boutiques", label: `Entreprises Vendeuses (${data.shops.length})` },
          { id: "commandes", label: `Commandes & Paiements (${data.orders.length})` },
          { id: "litiges", label: `Litiges & Signalements (${data.disputes.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 border cursor-pointer ${
              tab === t.id
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-neutral-700 border-neutral-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "boutiques" && (
        <div className="bg-white border border-neutral-200 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#FAFAFB] border-b text-left text-neutral-500 uppercase">
              <tr>
                <th className="px-4 py-3">Entreprise</th>
                <th className="px-4 py-3">Localisation</th>
                <th className="px-4 py-3">Vérification</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.shops.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-neutral-950">{s.tradeName}</p>
                    <p className="text-neutral-500">{s.legalName}</p>
                  </td>
                  <td className="px-4 py-3">{s.city}, {s.country}</td>
                  <td className="px-4 py-3 text-neutral-600">{s.verificationInfo || "—"}</td>
                  <td className="px-4 py-3 font-bold">{s.status}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => updateShopStatus(s.id, "VERIFIE")}
                      className="inline-flex items-center gap-1 text-forest-700 font-bold hover:underline cursor-pointer"
                    >
                      <BadgeCheck className="w-3.5 h-3.5" /> Vérifier
                    </button>
                    <button
                      onClick={() => updateShopStatus(s.id, "SUSPENDU")}
                      className="inline-flex items-center gap-1 text-amber-700 font-bold hover:underline cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" /> Suspendre
                    </button>
                    <button
                      onClick={() => updateShopStatus(s.id, "REFUSE")}
                      className="text-red-600 font-bold hover:underline cursor-pointer"
                    >
                      Refuser
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "commandes" && (
        <div className="space-y-3">
          <div className="flex gap-2 text-xs">
            {[
              { v: "ALL", l: "Toutes" },
              { v: "PAYE", l: "Payées" },
              { v: "EN_ATTENTE", l: "En attente prestataire" },
              { v: "A_ENCAISSER", l: "Espèces à encaisser" },
              { v: "REMBOURSE", l: "Remboursées" },
            ].map((f) => (
              <button
                key={f.v}
                onClick={() => setPaymentFilter(f.v)}
                className={`px-3 py-1.5 border cursor-pointer ${
                  paymentFilter === f.v
                    ? "bg-forest-700 text-white border-forest-700 font-bold"
                    : "bg-white border-neutral-200 text-neutral-700"
                }`}
              >
                {f.l}
              </button>
            ))}
          </div>

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAFAFB] border-b text-left text-neutral-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Réf. / Date</th>
                  <th className="px-4 py-3">Acheteur → Vendeur</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Commission</th>
                  <th className="px-4 py-3">Statuts</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold block">{o.reference}</span>
                      <span className="text-neutral-500">{formatDate(o.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {o.buyer.name} → <strong>{o.shop.tradeName}</strong>
                    </td>
                    <td className="px-4 py-3">{o.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatCurrency(o.totalAmount)}</td>
                    <td className="px-4 py-3 text-right font-bold text-forest-700">
                      {formatCurrency(o.commissionAmount)} ({o.commissionRate}%)
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold block">{o.paymentStatus}</span>
                      <span className="text-neutral-500">{o.orderStatus}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {o.orderStatus !== "REMBOURSEE" && (
                        <button
                          onClick={() => refundOrder(o.id, o.reference)}
                          className="inline-flex items-center gap-1 text-red-600 font-bold hover:underline cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Rembourser
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "litiges" && (
        <div className="space-y-3">
          {data.disputes.map((d) => (
            <div key={d.id} className="bg-white border border-neutral-200 p-4 flex items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-neutral-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Commande {d.order.reference} ({formatCurrency(d.order.totalAmount)}) — {d.reporter.name}
                </p>
                <p className="text-neutral-700">{d.reason}</p>
              </div>
              <span className="px-2.5 py-1 bg-wood-100 text-wood-900 font-bold">{d.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
