"use client";

import { useEffect, useState, useCallback } from "react";
import { Download } from "lucide-react";
import { formatCurrency, formatDate, formatNumber, downloadCSV } from "@/lib/format";

interface ReportData {
  summary: {
    totalRevenue: number;
    estimatedCostOfGoods: number;
    grossMargin: number;
    marginRate: number;
    totalPurchases: number;
    totalReceivables: number;
    totalPayables: number;
    totalStockValue: number;
  };
  sales: {
    reference: string;
    date: string;
    customer: string;
    channel: string;
    status: string;
    totalAmount: number;
    paidAmount: number;
  }[];
  clientReceivables: {
    reference: string;
    customer: string;
    saleDate: string;
    dueDate: string | null;
    totalAmount: number;
    paidAmount: number;
    balanceDue: number;
  }[];
  supplierPayables: {
    reference: string;
    supplier: string;
    orderDate: string;
    dueDate: string | null;
    totalAmount: number;
    paidAmount: number;
    balanceDue: number;
  }[];
  stockReport: {
    sku: string;
    name: string;
    category: string;
    species: string;
    warehouse: string;
    stockQuantity: number;
    minStockLevel: number;
    purchasePrice: number;
    salePrice: number;
    stockValue: number;
  }[];
}

export default function RapportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tab, setTab] = useState<"ventes" | "stocks" | "creances" | "dettes">("ventes");
  const [data, setData] = useState<ReportData | null>(null);

  const loadReports = useCallback(async () => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await fetch(`/api/reports?${params.toString()}`);
    const json = await res.json();
    if (res.ok) setData(json);
  }, [from, to]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExport = () => {
    if (!data) return;
    if (tab === "ventes") {
      downloadCSV(
        "rapport-ventes-light-woods.csv",
        ["Référence", "Date", "Client", "Canal", "Statut", "Total TTC", "Payé"],
        data.sales.map((s) => [
          s.reference,
          formatDate(s.date),
          s.customer,
          s.channel,
          s.status,
          s.totalAmount,
          s.paidAmount,
        ])
      );
    } else if (tab === "stocks") {
      downloadCSV(
        "etat-stocks-light-woods.csv",
        ["SKU", "Produit", "Essence", "Dépôt", "Stock", "Seuil Min", "Valeur Achat (€)"],
        data.stockReport.map((p) => [
          p.sku,
          p.name,
          p.species,
          p.warehouse,
          p.stockQuantity,
          p.minStockLevel,
          p.stockValue,
        ])
      );
    } else if (tab === "creances") {
      downloadCSV(
        "creances-clients-light-woods.csv",
        ["Référence", "Client", "Date", "Total", "Payé", "Reste dû"],
        data.clientReceivables.map((c) => [
          c.reference,
          c.customer,
          formatDate(c.saleDate),
          c.totalAmount,
          c.paidAmount,
          c.balanceDue,
        ])
      );
    } else {
      downloadCSV(
        "dettes-fournisseurs-light-woods.csv",
        ["Référence", "Fournisseur", "Date", "Total", "Payé", "Reste dû"],
        data.supplierPayables.map((p) => [
          p.reference,
          p.supplier,
          formatDate(p.orderDate),
          p.totalAmount,
          p.paidAmount,
          p.balanceDue,
        ])
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Rapports & Exports CSV</h1>
          <p className="text-sm text-neutral-600">
            Analyse des marges, état valorisé des stocks, créances clients et dettes fournisseurs.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Exporter CSV
        </button>
      </div>

      {/* Filtre période */}
      <div className="bg-white p-4 rounded-2xl border border-wood-100 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-neutral-600 font-medium">Du</span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm"
          />
          <span className="text-neutral-600 font-medium">au</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-neutral-300 text-sm"
          />
        </div>
      </div>

      {data && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-wood-100">
              <p className="text-xs text-neutral-500">Chiffre d&apos;affaires</p>
              <p className="text-xl font-bold text-forest-950 mt-1">
                {formatCurrency(data.summary.totalRevenue)}
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-wood-100">
              <p className="text-xs text-neutral-500">Marge brute estimée</p>
              <p className="text-xl font-bold text-emerald-700 mt-1">
                {formatCurrency(data.summary.grossMargin)} ({formatNumber(data.summary.marginRate, 1)}%)
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-wood-100">
              <p className="text-xs text-neutral-500">Créances clients</p>
              <p className="text-xl font-bold text-amber-800 mt-1">
                {formatCurrency(data.summary.totalReceivables)}
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-wood-100">
              <p className="text-xs text-neutral-500">Dettes fournisseurs</p>
              <p className="text-xl font-bold text-red-700 mt-1">
                {formatCurrency(data.summary.totalPayables)}
              </p>
            </div>
          </div>

          <div className="flex gap-2 border-b border-wood-200 pb-2">
            {[
              { id: "ventes", label: "Ventes & Marges" },
              { id: "stocks", label: "État des stocks" },
              { id: "creances", label: "Créances clients" },
              { id: "dettes", label: "Dettes fournisseurs" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  tab === t.id
                    ? "bg-forest-900 text-white"
                    : "bg-white text-neutral-700 hover:bg-forest-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              {tab === "ventes" && (
                <table className="w-full text-sm">
                  <thead className="bg-wood-50/80 border-b text-left text-xs uppercase text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">Réf.</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 text-right">Total TTC</th>
                      <th className="px-4 py-3 text-right">Payé</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.sales.map((s) => (
                      <tr key={s.reference}>
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold">{s.reference}</td>
                        <td className="px-4 py-2.5 text-xs">{formatDate(s.date)}</td>
                        <td className="px-4 py-2.5">{s.customer}</td>
                        <td className="px-4 py-2.5 text-xs">{s.status}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(s.totalAmount)}</td>
                        <td className="px-4 py-2.5 text-right text-emerald-700">{formatCurrency(s.paidAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tab === "stocks" && (
                <table className="w-full text-sm">
                  <thead className="bg-wood-50/80 border-b text-left text-xs uppercase text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Produit</th>
                      <th className="px-4 py-3">Dépôt</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3 text-right">Valeur (Achat)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.stockReport.map((p) => (
                      <tr key={p.sku}>
                        <td className="px-4 py-2.5 font-mono text-xs">{p.sku}</td>
                        <td className="px-4 py-2.5 font-medium">{p.name}</td>
                        <td className="px-4 py-2.5 text-xs">{p.warehouse}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{formatNumber(p.stockQuantity)}</td>
                        <td className="px-4 py-2.5 text-right font-bold">{formatCurrency(p.stockValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tab === "creances" && (
                <table className="w-full text-sm">
                  <thead className="bg-wood-50/80 border-b text-left text-xs uppercase text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">Réf.</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Reste dû</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.clientReceivables.map((c) => (
                      <tr key={c.reference}>
                        <td className="px-4 py-2.5 font-mono text-xs">{c.reference}</td>
                        <td className="px-4 py-2.5">{c.customer}</td>
                        <td className="px-4 py-2.5 text-xs">{formatDate(c.saleDate)}</td>
                        <td className="px-4 py-2.5 text-right">{formatCurrency(c.totalAmount)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-amber-800">
                          {formatCurrency(c.balanceDue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tab === "dettes" && (
                <table className="w-full text-sm">
                  <thead className="bg-wood-50/80 border-b text-left text-xs uppercase text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">Réf.</th>
                      <th className="px-4 py-3">Fournisseur</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Reste dû</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.supplierPayables.map((p) => (
                      <tr key={p.reference}>
                        <td className="px-4 py-2.5 font-mono text-xs">{p.reference}</td>
                        <td className="px-4 py-2.5">{p.supplier}</td>
                        <td className="px-4 py-2.5 text-xs">{formatDate(p.orderDate)}</td>
                        <td className="px-4 py-2.5 text-right">{formatCurrency(p.totalAmount)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-red-700">
                          {formatCurrency(p.balanceDue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
