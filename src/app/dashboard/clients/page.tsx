"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Search, Archive, Edit2, Eye, X } from "lucide-react";
import {
  formatCurrency,
  formatDate,
  CUSTOMER_TYPE_LABELS,
  SALE_STATUS_LABELS,
  SALE_CHANNEL_LABELS,
} from "@/lib/format";

interface ClientItem {
  id: string;
  code: string;
  name: string;
  type: string;
  phone: string;
  email: string | null;
  secondaryContact: string | null;
  address: string | null;
  city: string | null;
  contactPerson: string | null;
  purchasePurpose: string | null;
  notes: string | null;
  isArchived: boolean;
  totalBilled: number;
  totalPaid: number;
  balanceDue: number;
  salesCount: number;
  sales: {
    id: string;
    reference: string;
    status: string;
    channel: string;
    saleDate: string;
    totalAmount: number;
    paidAmount: number;
    purchasePurpose: string | null;
  }[];
}

const EMPTY_FORM = {
  name: "",
  type: "PARTICULIER",
  phone: "",
  email: "",
  secondaryContact: "",
  address: "",
  city: "",
  contactPerson: "",
  purchasePurpose: "Construction",
  notes: "",
};

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState<ClientItem | null>(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (typeFilter) params.set("type", typeFilter);
    if (showArchived) params.set("archived", "true");
    const res = await fetch(`/api/clients?${params.toString()}`);
    const data = await res.json();
    if (res.ok) setClients(data.customers || []);
    setLoading(false);
  }, [search, typeFilter, showArchived]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (c: ClientItem) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      type: c.type,
      phone: c.phone,
      email: c.email || "",
      secondaryContact: c.secondaryContact || "",
      address: c.address || "",
      city: c.city || "",
      contactPerson: c.contactPerson || "",
      purchasePurpose: c.purchasePurpose || "",
      notes: c.notes || "",
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/clients/${editingId}` : "/api/clients";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'enregistrement.");
      } else {
        setModalOpen(false);
        loadClients();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (c: ClientItem) => {
    if (!confirm(`${c.isArchived ? "Restaurer" : "Archiver"} la fiche de ${c.name} ?`)) return;
    await fetch(`/api/clients/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !c.isArchived }),
    });
    loadClients();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Gestion des clients</h1>
          <p className="text-sm text-neutral-600">
            Fiches clients (en ligne & en magasin), motifs d&apos;achat, historique des ventes et créances.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold transition w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouveau client
        </button>
      </div>

      {/* Filtres */}
      <div className="bg-white p-4 rounded-2xl border border-wood-100 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher nom, code, téléphone, motif d'achat..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
        >
          <option value="">Tous les types</option>
          {Object.entries(CUSTOMER_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded"
          />
          Afficher archivés
        </label>
      </div>

      {/* Tableau */}
      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Motif / Projet</th>
                <th className="px-4 py-3 text-right">Facturé</th>
                <th className="px-4 py-3 text-right">Solde dû</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                    Chargement des clients...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                    Aucun client trouvé.
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.id} className="hover:bg-forest-50/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-neutral-900">{c.name}</p>
                      <p className="text-xs text-neutral-500 font-mono">{c.code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-forest-50 text-forest-800">
                        {CUSTOMER_TYPE_LABELS[c.type] || c.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-700">
                      <p>{c.phone}</p>
                      {c.email && <p className="text-neutral-500">{c.email}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-wood-800 font-medium">
                      {c.purchasePurpose || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(c.totalBilled)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      <span className={c.balanceDue > 0 ? "text-amber-700" : "text-emerald-700"}>
                        {formatCurrency(c.balanceDue)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setSelectedClient(c)}
                          title="Voir la fiche"
                          className="p-1.5 rounded-lg hover:bg-forest-100 text-forest-800 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          title="Modifier"
                          className="p-1.5 rounded-lg hover:bg-wood-100 text-wood-800 cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleArchive(c)}
                          title={c.isArchived ? "Restaurer" : "Archiver"}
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

      {/* Modal création / édition */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-forest-950">
                {editingId ? "Modifier la fiche client" : "Nouveau client"}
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
                  <label className="block text-xs font-semibold mb-1">Type de client</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {Object.entries(CUSTOMER_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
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
                  <label className="block text-xs font-semibold mb-1">
                    Motif / Projet d&apos;achat du bois
                  </label>
                  <input
                    value={form.purchasePurpose}
                    onChange={(e) => setForm({ ...form, purchasePurpose: e.target.value })}
                    placeholder="Charpente, Construction, Menuiserie, Revente..."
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
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                />
              </div>
              {error && (
                <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{error}</div>
              )}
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

      {/* Modal détail client & historique */}
      {selectedClient && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-forest-950">{selectedClient.name}</h2>
                <p className="text-xs text-neutral-500">
                  {selectedClient.code} • {CUSTOMER_TYPE_LABELS[selectedClient.type]}
                </p>
              </div>
              <button onClick={() => setSelectedClient(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm bg-wood-50/70 p-4 rounded-xl border border-wood-100 mb-5">
              <div>
                <span className="text-xs text-neutral-500 block">Téléphone / Email</span>
                <span className="font-medium">
                  {selectedClient.phone} {selectedClient.email ? `• ${selectedClient.email}` : ""}
                </span>
              </div>
              <div>
                <span className="text-xs text-neutral-500 block">Motif / Projet d&apos;achat</span>
                <span className="font-medium text-wood-900">
                  {selectedClient.purchasePurpose || "Non renseigné"}
                </span>
              </div>
              <div>
                <span className="text-xs text-neutral-500 block">Adresse</span>
                <span>
                  {[selectedClient.address, selectedClient.city].filter(Boolean).join(", ") || "—"}
                </span>
              </div>
              <div>
                <span className="text-xs text-neutral-500 block">Solde restant dû</span>
                <span className="font-bold text-amber-800">
                  {formatCurrency(selectedClient.balanceDue)}
                </span>
              </div>
            </div>

            <h3 className="font-bold text-sm text-forest-950 mb-2">
              Historique des devis et ventes ({selectedClient.sales.length})
            </h3>
            {selectedClient.sales.length === 0 ? (
              <p className="text-xs text-neutral-500">Aucune opération enregistrée.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-neutral-500 border-b">
                    <th className="pb-2">Réf.</th>
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Canal</th>
                    <th className="pb-2">Statut</th>
                    <th className="pb-2 text-right">Total</th>
                    <th className="pb-2 text-right">Payé</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {selectedClient.sales.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 font-mono font-semibold">{s.reference}</td>
                      <td className="py-2">{formatDate(s.saleDate)}</td>
                      <td className="py-2">{SALE_CHANNEL_LABELS[s.channel]}</td>
                      <td className="py-2">{SALE_STATUS_LABELS[s.status]}</td>
                      <td className="py-2 text-right font-semibold">{formatCurrency(s.totalAmount)}</td>
                      <td className="py-2 text-right text-emerald-700">{formatCurrency(s.paidAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
