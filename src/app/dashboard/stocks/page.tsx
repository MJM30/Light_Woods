"use client";

import { useEffect, useState, useCallback } from "react";
import { ArrowDownCircle, ArrowUpCircle, SlidersHorizontal, X } from "lucide-react";
import { formatDateTime, formatNumber, UNIT_LABELS } from "@/lib/format";

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  stockQuantity: number;
  minStockLevel: number;
  unit: string;
  warehouse: { name: string };
}

interface MovementItem {
  id: string;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  referenceCode: string | null;
  createdAt: string;
  product: { sku: string; name: string; unit: string };
  warehouse: { name: string };
  user: { name: string } | null;
}

export default function StocksPage() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [movements, setMovements] = useState<MovementItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    productId: "",
    type: "ENTREE",
    quantity: "1",
    reason: "",
    referenceCode: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const [pRes, mRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/stocks/movements"),
    ]);
    const pData = await pRes.json();
    const mData = await mRes.json();
    if (pRes.ok) {
      setProducts(pData.products || []);
      if (pData.products?.[0] && !form.productId) {
        setForm((f) => ({ ...f, productId: pData.products[0].id }));
      }
    }
    if (mRes.ok) setMovements(mData.movements || []);
  }, [form.productId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/stocks/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Erreur mouvement stock");
      else {
        setModalOpen(false);
        setForm((f) => ({ ...f, quantity: "1", reason: "", referenceCode: "" }));
        loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Stocks & Mouvements de bois</h1>
          <p className="text-sm text-neutral-600">
            Suivi en temps réel des entrées, sorties et ajustements avec contrôle de disponibilité.
          </p>
        </div>
        <button
          onClick={() => {
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Enregistrer un mouvement
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-wood-100">
          <h2 className="font-bold text-forest-950 text-base">
            Historique des mouvements de stock
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Produit</th>
                <th className="px-4 py-3">Dépôt</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Quantité</th>
                <th className="px-4 py-3 text-right">Avant → Après</th>
                <th className="px-4 py-3">Motif / Référence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {movements.map((m) => (
                <tr key={m.id} className="hover:bg-forest-50/40">
                  <td className="px-4 py-3 text-xs text-neutral-500">
                    {formatDateTime(m.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-neutral-900">{m.product.name}</p>
                    <p className="text-xs text-neutral-500 font-mono">{m.product.sku}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{m.warehouse.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                        m.type === "ENTREE"
                          ? "bg-emerald-100 text-emerald-800"
                          : m.type === "SORTIE"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {m.type === "ENTREE" ? (
                        <ArrowDownCircle className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                      )}
                      {m.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold">
                    {formatNumber(m.quantity)} {UNIT_LABELS[m.product.unit]}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-neutral-600">
                    {formatNumber(m.previousStock)} →{" "}
                    <span className="font-bold text-neutral-900">{formatNumber(m.newStock)}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-700">
                    {m.reason}
                    {m.referenceCode && (
                      <span className="ml-1.5 font-mono text-forest-800">({m.referenceCode})</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-forest-950">Mouvement de stock manuel</h2>
              <button onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Produit *</label>
                <select
                  required
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock : {formatNumber(p.stockQuantity)} {UNIT_LABELS[p.unit]})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    <option value="ENTREE">Entrée de stock</option>
                    <option value="SORTIE">Sortie de stock</option>
                    <option value="AJUSTEMENT">Ajustement (inventaire)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {form.type === "AJUSTEMENT" ? "Nouveau stock exact *" : "Quantité *"}
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    min="0.001"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Motif *</label>
                <input
                  required
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Ex: Inventaire mensuel, casse, retour client..."
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Référence (optionnel)</label>
                <input
                  value={form.referenceCode}
                  onChange={(e) => setForm({ ...form, referenceCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                />
              </div>
              {error && <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{error}</div>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-forest-900 text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? "Validation..." : "Valider"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
