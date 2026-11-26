"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Search, Archive, Edit2, X } from "lucide-react";
import { formatCurrency } from "@/lib/format";

interface SupplierItem {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  contactPerson: string | null;
  address: string | null;
  city: string | null;
  woodTypes: string | null;
  paymentTerms: string | null;
  notes: string | null;
  isArchived: boolean;
  totalPurchased: number;
  totalPaid: number;
  balanceDue: number;
  purchasesCount: number;
}

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  contactPerson: "",
  address: "",
  city: "",
  woodTypes: "",
  paymentTerms: "30 jours fin de mois",
  notes: "",
};

export default function FournisseursPage() {
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (showArchived) params.set("archived", "true");
    const res = await fetch(`/api/suppliers?${params.toString()}`);
    const data = await res.json();
    if (res.ok) setSuppliers(data.suppliers || []);
    setLoading(false);
  }, [search, showArchived]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/suppliers/${editingId}` : "/api/suppliers";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Erreur d'enregistrement");
      else {
        setModalOpen(false);
        loadSuppliers();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (s: SupplierItem) => {
    if (!confirm(`${s.isArchived ? "Restaurer" : "Archiver"} ${s.name} ?`)) return;
    await fetch(`/api/suppliers/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !s.isArchived }),
    });
    loadSuppliers();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Gestion des fournisseurs</h1>
          <p className="text-sm text-neutral-600">
            Scieries, importateurs, essences fournies, délais de paiement et soldes dus.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_FORM);
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouveau fournisseur
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-wood-100 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher fournisseur, essence fournie, ville..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 text-sm"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Afficher archivés
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Fournisseur</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Bois / Produits fournis</th>
                <th className="px-4 py-3">Conditions paiement</th>
                <th className="px-4 py-3 text-right">Achats</th>
                <th className="px-4 py-3 text-right">Solde dû</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                    Chargement...
                  </td>
                </tr>
              ) : suppliers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                    Aucun fournisseur trouvé.
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-forest-50/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-neutral-900">{s.name}</p>
                      <p className="text-xs text-neutral-500 font-mono">
                        {s.code} {s.city ? `• ${s.city}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{s.phone}</p>
                      {s.contactPerson && <p className="text-neutral-500">{s.contactPerson}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-wood-800 max-w-xs">
                      {s.woodTypes || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-600">
                      {s.paymentTerms || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(s.totalPurchased)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      <span className={s.balanceDue > 0 ? "text-red-700" : "text-emerald-700"}>
                        {formatCurrency(s.balanceDue)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => {
                            setEditingId(s.id);
                            setForm({
                              name: s.name,
                              phone: s.phone,
                              email: s.email || "",
                              contactPerson: s.contactPerson || "",
                              address: s.address || "",
                              city: s.city || "",
                              woodTypes: s.woodTypes || "",
                              paymentTerms: s.paymentTerms || "",
                              notes: s.notes || "",
                            });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-wood-100 text-wood-800 cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleArchive(s)}
                          className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-600 cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-forest-950">
                {editingId ? "Modifier le fournisseur" : "Nouveau fournisseur"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nom / Raison sociale *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Téléphone *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Courriel</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Personne de contact</label>
                  <input
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Adresse</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Ville</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Types de bois ou produits fournis
                  </label>
                  <input
                    value={form.woodTypes}
                    onChange={(e) => setForm({ ...form, woodTypes: e.target.value })}
                    placeholder="Sapin, Douglas, Chêne massif, Contreplaqué..."
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Conditions et délais de paiement
                  </label>
                  <input
                    value={form.paymentTerms}
                    onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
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
