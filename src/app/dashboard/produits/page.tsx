"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Search, Edit2, X } from "lucide-react";
import {
  formatCurrency,
  formatNumber,
  UNIT_LABELS,
  CONDITION_LABELS,
} from "@/lib/format";

interface Warehouse {
  id: string;
  name: string;
}

interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  species: string;
  lengthCm: number | null;
  widthCm: number | null;
  thicknessMm: number | null;
  unit: string;
  purchasePrice: number;
  salePrice: number;
  stockQuantity: number;
  minStockLevel: number;
  warehouseId: string;
  warehouse: { id: string; name: string };
  condition: string;
  description: string | null;
  isPublished: boolean;
}

export default function ProduitsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [search, setSearch] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "Charpente",
    species: "Sapin du Nord",
    lengthCm: "400",
    widthCm: "20",
    thicknessMm: "75",
    unit: "PIECE",
    purchasePrice: "0",
    salePrice: "0",
    stockQuantity: "0",
    minStockLevel: "10",
    warehouseId: "",
    condition: "SEC",
    description: "",
    isPublished: true,
  });

  const loadProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (warehouseFilter) params.set("warehouseId", warehouseFilter);
    const res = await fetch(`/api/products?${params.toString()}`);
    const data = await res.json();
    if (res.ok) {
      setProducts(data.products || []);
      setWarehouses(data.warehouses || []);
    }
    setLoading(false);
  }, [search, warehouseFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      sku: `BOIS-${Math.floor(1000 + Math.random() * 9000)}`,
      name: "",
      category: "Charpente",
      species: "",
      lengthCm: "",
      widthCm: "",
      thicknessMm: "",
      unit: "PIECE",
      purchasePrice: "0",
      salePrice: "0",
      stockQuantity: "0",
      minStockLevel: "10",
      warehouseId: warehouses[0]?.id || "",
      condition: "SEC",
      description: "",
      isPublished: true,
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: ProductItem) => {
    setEditingId(p.id);
    setForm({
      sku: p.sku,
      name: p.name,
      category: p.category,
      species: p.species,
      lengthCm: p.lengthCm != null ? String(p.lengthCm) : "",
      widthCm: p.widthCm != null ? String(p.widthCm) : "",
      thicknessMm: p.thicknessMm != null ? String(p.thicknessMm) : "",
      unit: p.unit,
      purchasePrice: String(p.purchasePrice),
      salePrice: String(p.salePrice),
      stockQuantity: String(p.stockQuantity),
      minStockLevel: String(p.minStockLevel),
      warehouseId: p.warehouseId,
      condition: p.condition,
      description: p.description || "",
      isPublished: p.isPublished,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      sku: form.sku,
      name: form.name,
      category: form.category,
      species: form.species,
      lengthCm: form.lengthCm ? Number(form.lengthCm) : null,
      widthCm: form.widthCm ? Number(form.widthCm) : null,
      thicknessMm: form.thicknessMm ? Number(form.thicknessMm) : null,
      unit: form.unit,
      purchasePrice: Number(form.purchasePrice),
      salePrice: Number(form.salePrice),
      ...(editingId ? {} : { stockQuantity: Number(form.stockQuantity) }),
      minStockLevel: Number(form.minStockLevel),
      warehouseId: form.warehouseId,
      condition: form.condition,
      description: form.description,
      isPublished: form.isPublished,
    };

    try {
      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Erreur d'enregistrement");
      else {
        setModalOpen(false);
        loadProducts();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Catalogue des bois</h1>
          <p className="text-sm text-neutral-600">
            Essences, dimensions, unités de mesure, tarifs d&apos;achat/vente et publication sur le site vitrine.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouveau produit bois
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-wood-100 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher nom, SKU, essence, catégorie..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 text-sm"
          />
        </div>
        <select
          value={warehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
        >
          <option value="">Tous les dépôts</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Produit / SKU</th>
                <th className="px-4 py-3">Essence & État</th>
                <th className="px-4 py-3">Dimensions</th>
                <th className="px-4 py-3">Dépôt</th>
                <th className="px-4 py-3 text-right">Prix achat</th>
                <th className="px-4 py-3 text-right">Prix vente</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-neutral-500">
                    Chargement...
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const isLow = p.stockQuantity <= p.minStockLevel;
                  return (
                    <tr key={p.id} className="hover:bg-forest-50/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-neutral-900">{p.name}</p>
                        <p className="text-xs text-neutral-500 font-mono">
                          {p.sku} • {p.category}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-wood-800">{p.species}</p>
                        <p className="text-neutral-500">{CONDITION_LABELS[p.condition]}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-600">
                        {p.lengthCm || "—"} × {p.widthCm || "—"} cm / {p.thicknessMm || "—"} mm
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-700">{p.warehouse.name}</td>
                      <td className="px-4 py-3 text-right text-neutral-600">
                        {formatCurrency(p.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-forest-900">
                        {formatCurrency(p.salePrice)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                            p.stockQuantity <= 0
                              ? "bg-red-100 text-red-700"
                              : isLow
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {formatNumber(p.stockQuantity)} {UNIT_LABELS[p.unit]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg hover:bg-wood-100 text-wood-800 cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-forest-950">
                {editingId ? "Modifier le produit" : "Nouveau produit bois"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">SKU *</label>
                  <input
                    required
                    disabled={!!editingId}
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm disabled:bg-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nom du produit *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Catégorie *</label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Essence de bois *</label>
                  <input
                    required
                    value={form.species}
                    onChange={(e) => setForm({ ...form, species: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Dépôt *</label>
                  <select
                    required
                    value={form.warehouseId}
                    onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">État du bois</label>
                  <select
                    value={form.condition}
                    onChange={(e) => setForm({ ...form, condition: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {Object.entries(CONDITION_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Long. (cm)</label>
                    <input
                      type="number"
                      step="any"
                      value={form.lengthCm}
                      onChange={(e) => setForm({ ...form, lengthCm: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Larg. (cm)</label>
                    <input
                      type="number"
                      step="any"
                      value={form.widthCm}
                      onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Ép. (mm)</label>
                    <input
                      type="number"
                      step="any"
                      value={form.thicknessMm}
                      onChange={(e) => setForm({ ...form, thicknessMm: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unité de mesure</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {Object.entries(UNIT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Seuil min. stock</label>
                  <input
                    type="number"
                    step="any"
                    value={form.minStockLevel}
                    onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Prix d&apos;achat HT (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.purchasePrice}
                    onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Prix de vente HT (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                {!editingId && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Stock initial</label>
                    <input
                      type="number"
                      step="any"
                      value={form.stockQuantity}
                      onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                />
                Afficher ce produit sur le site vitrine public
              </label>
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
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
