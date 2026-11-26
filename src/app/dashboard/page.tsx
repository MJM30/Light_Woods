"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Table2,
  Filter,
  ArrowUpDown,
  Download,
  Plus,
  X,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  formatCurrency,
  formatNumber,
  UNIT_LABELS,
  downloadCSV,
} from "@/lib/format";

interface DashboardData {
  kpis: {
    revenue: number;
    expenses: number;
    stockValue: number;
    clientReceivables: number;
    supplierPayables: number;
    totalCashBalance: number;
    lowStockCount: number;
    pendingOnlineOrders: number;
  };
  stockBySpecies: { species: string; quantity: number; value: number }[];
  salesVsPurchasesChart: { date: string; ventes: number; achats: number }[];
}

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  species: string;
  salePrice: number;
  purchasePrice: number;
  stockQuantity: number;
  minStockLevel: number;
  unit: string;
  warehouse: { name: string };
}

export default function DashboardPage() {
  const [period, setPeriod] = useState("30d");
  const [showStats, setShowStats] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetch(`/api/dashboard?period=${period}`).then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ])
      .then(([dash, prod]) => {
        if (!active) return;
        if (!dash.error) setData(dash);
        if (prod.products) setProducts(prod.products);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === products.length) setSelectedIds([]);
    else setSelectedIds(products.map((p) => p.id));
  };

  const handleExport = () => {
    downloadCSV(
      "dashboard-stocks-light-woods.csv",
      ["SKU", "Produit", "Essence", "Prix Vente ($)", "Stock", "Valeur ($)", "Dépôt"],
      products.map((p) => [
        p.sku,
        p.name,
        p.species,
        p.salePrice,
        p.stockQuantity,
        p.stockQuantity * p.salePrice,
        p.warehouse.name,
      ])
    );
  };

  return (
    <div className="space-y-5 relative pb-14">
      {/* Barre d'outils supérieure fidèle à la maquette */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 bg-white text-xs font-semibold text-neutral-800">
            <Table2 className="w-3.5 h-3.5 text-neutral-500" />
            Vue Tableau
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-neutral-200 bg-white text-xs text-neutral-700">
            <Filter className="w-3.5 h-3.5 text-neutral-500" />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
            >
              <option value="7d">7 derniers jours</option>
              <option value="30d">30 derniers jours</option>
              <option value="90d">Trimestre</option>
              <option value="1y">1 an</option>
            </select>
          </div>

          <button
            onClick={() => setProducts((p) => [...p].reverse())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-700 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-neutral-500" />
            Trier
          </button>

          <label className="inline-flex items-center gap-2 pl-2 text-xs font-medium text-neutral-700 cursor-pointer">
            <span>Afficher statistiques</span>
            <button
              type="button"
              onClick={() => setShowStats(!showStats)}
              className={`w-9 h-5 flex items-center px-0.5 transition cursor-pointer ${
                showStats ? "bg-forest-700 justify-end" : "bg-neutral-300 justify-start"
              }`}
            >
              <span className="w-4 h-4 bg-white block" />
            </button>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exporter
          </button>
          <Link
            href="/dashboard/produits"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-950 hover:bg-forest-800 text-white text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Nouveau produit
          </Link>
        </div>
      </div>

      {/* Bandeau KPI 4 colonnes unifié (fidèle à la maquette) */}
      {showStats && data && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
          <div className="p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
              <span>Chiffre d&apos;affaires</span>
              <Info className="w-3.5 h-3.5 text-neutral-400" />
            </div>
            <p className="text-2xl font-bold text-neutral-950">
              {formatCurrency(data.kpis.revenue)}
            </p>
            <p className="text-[11px] text-neutral-500">
              vs mois dernier{" "}
              <span className="ml-1 px-1.5 py-0.5 bg-forest-100 text-forest-800 font-semibold">
                +12%
              </span>
            </p>
          </div>

          <div className="p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
              <span>Valeur du stock</span>
              <Info className="w-3.5 h-3.5 text-neutral-400" />
            </div>
            <p className="text-2xl font-bold text-neutral-950">
              {formatCurrency(data.kpis.stockValue)}
            </p>
            <p className="text-[11px] text-neutral-500">
              vs mois dernier{" "}
              <span className="ml-1 px-1.5 py-0.5 bg-forest-100 text-forest-800 font-semibold">
                +9%
              </span>
            </p>
          </div>

          <div className="p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
              <span>Trésorerie totale</span>
              <Info className="w-3.5 h-3.5 text-neutral-400" />
            </div>
            <p className="text-2xl font-bold text-neutral-950">
              {formatCurrency(data.kpis.totalCashBalance)}
            </p>
            <p className="text-[11px] text-neutral-500">
              vs mois dernier{" "}
              <span className="ml-1 px-1.5 py-0.5 bg-forest-100 text-forest-800 font-semibold">
                +7%
              </span>
            </p>
          </div>

          <div className="p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
              <span>Créances clients</span>
              <Info className="w-3.5 h-3.5 text-neutral-400" />
            </div>
            <p className="text-2xl font-bold text-neutral-950">
              {formatCurrency(data.kpis.clientReceivables)}
            </p>
            <p className="text-[11px] text-neutral-500">
              Alertes stock{" "}
              <span className="ml-1 px-1.5 py-0.5 bg-wood-100 text-wood-900 font-semibold">
                {data.kpis.lowStockCount} produit(s)
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Tableau principal épuré avec cases à cocher & statuts (fidèle à la maquette) */}
      <div className="border border-neutral-200 bg-white overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#FAFAFB] border-b border-neutral-200 text-left text-neutral-500 font-semibold">
            <tr>
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  checked={products.length > 0 && selectedIds.length === products.length}
                  onChange={toggleAll}
                  className="accent-forest-700 cursor-pointer"
                />
              </th>
              <th className="px-4 py-3">Produit bois</th>
              <th className="px-4 py-3">Prix HT</th>
              <th className="px-4 py-3">Essence</th>
              <th className="px-4 py-3">Valeur stock</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Dépôt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-neutral-400">
                  Chargement des données...
                </td>
              </tr>
            ) : (
              products.map((p) => {
                const selected = selectedIds.includes(p.id);
                const status =
                  p.stockQuantity <= 0
                    ? { label: "Épuisé", cls: "bg-red-50 text-red-700" }
                    : p.stockQuantity <= p.minStockLevel
                      ? { label: "Réappro", cls: "bg-wood-100 text-wood-900" }
                      : { label: "En stock", cls: "bg-forest-100 text-forest-900" };

                return (
                  <tr
                    key={p.id}
                    className={`transition ${
                      selected ? "bg-wood-50" : "hover:bg-[#FAFAFB]"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSelect(p.id)}
                        className="accent-forest-700 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-950">
                      {p.name}
                      <span className="block text-[10px] font-mono text-neutral-400 font-normal">
                        {p.sku}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-neutral-800">
                      {formatCurrency(p.salePrice)}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{p.species}</td>
                    <td className="px-4 py-3 font-semibold text-neutral-900">
                      {formatCurrency(p.stockQuantity * p.salePrice)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-800">
                      {formatNumber(p.stockQuantity)} {UNIT_LABELS[p.unit] || p.unit}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-[11px] font-semibold ${status.cls}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{p.warehouse.name}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Pied de pagination fidèle à la maquette */}
        <div className="px-4 py-3 border-t border-neutral-200 bg-[#FAFAFB] flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600">
          <div className="flex items-center gap-2">
            <span>Affichage</span>
            <span className="px-2 py-1 bg-white border border-neutral-200 font-semibold">
              {products.length}
            </span>
            <span>produits</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-7 h-7 flex items-center justify-center bg-forest-700 text-white font-bold">
              1
            </span>
            <Link
              href="/dashboard/produits"
              className="px-2.5 h-7 flex items-center border border-neutral-200 bg-white hover:bg-neutral-50 font-medium"
            >
              Gérer tout →
            </Link>
          </div>
        </div>
      </div>

      {/* Graphiques analytiques (affichés quand "Afficher statistiques" est activé) */}
      {showStats && data && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="border border-neutral-200 bg-white p-5">
            <h3 className="text-sm font-bold text-neutral-950 mb-4">
              Ventes vs Achats (USD)
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.salesVsPurchasesChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: number) => formatCurrency(val)} />
                  <Legend />
                  <Bar dataKey="ventes" name="Ventes ($)" fill="#168A3E" />
                  <Bar dataKey="achats" name="Achats ($)" fill="#D98A1B" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-neutral-200 bg-white p-5">
            <h3 className="text-sm font-bold text-neutral-950 mb-4">
              Stock disponible par essence congolaise
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.stockBySpecies} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="species" type="category" width={115} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: number) => `${formatNumber(val)} unités`} />
                  <Bar dataKey="quantity" name="Quantité" fill="#0F5E2A" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Barre flottante de sélection multiple (fidèle à la maquette) */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 bg-white border border-neutral-300 shadow-lg px-4 py-2.5 flex items-center gap-4 text-xs">
          <span className="font-bold text-neutral-950">
            {selectedIds.length} sélectionné(s)
          </span>
          <Link
            href="/dashboard/stocks"
            className="text-forest-700 font-semibold hover:underline"
          >
            Ajuster le stock
          </Link>
          <button
            onClick={handleExport}
            className="text-neutral-700 font-semibold hover:underline cursor-pointer"
          >
            Exporter CSV
          </button>
          <button
            onClick={() => setSelectedIds([])}
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
