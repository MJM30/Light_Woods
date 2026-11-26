"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Search,
  Printer,
  CheckCircle,
  CreditCard,
  XCircle,
  X,
  Trash2,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  SALE_CHANNEL_LABELS,
  SALE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  UNIT_LABELS,
} from "@/lib/format";

interface SaleItemRow {
  id: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
  product: { id: string; sku: string; name: string; unit: string };
}

interface SaleRecord {
  id: string;
  reference: string;
  channel: string;
  status: string;
  purchasePurpose: string | null;
  saleDate: string;
  dueDate: string | null;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  extraFees: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: string;
  stockDeducted: boolean;
  notes: string | null;
  customer: {
    id: string;
    code: string;
    name: string;
    phone: string;
    address: string | null;
    city: string | null;
  };
  items: SaleItemRow[];
}

export default function VentesPage() {
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [clients, setClients] = useState<{ id: string; name: string; purchasePurpose: string | null }[]>([]);
  const [products, setProducts] = useState<{ id: string; name: string; salePrice: number; stockQuantity: number; unit: string }[]>([]);
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal création vente/devis
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: "",
    channel: "PHYSIQUE",
    status: "CONFIRMEE",
    purchasePurpose: "",
    dueDate: "",
    discountAmount: "0",
    taxRate: "20",
    extraFees: "0",
    paymentMethod: "ESPECES",
    initialPayment: "0",
    cashAccountId: "",
    notes: "",
  });
  const [lines, setLines] = useState<{ productId: string; quantity: number; unitPrice: number }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal paiement
  const [paySale, setPaySale] = useState<SaleRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("ESPECES");
  const [payAccountId, setPayAccountId] = useState("");

  // Modal facture imprimable
  const [invoiceSale, setInvoiceSale] = useState<SaleRecord | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    if (channelFilter) params.set("channel", channelFilter);

    const [sRes, cRes, pRes, tRes] = await Promise.all([
      fetch(`/api/sales?${params.toString()}`),
      fetch("/api/clients"),
      fetch("/api/products"),
      fetch("/api/treasury"),
    ]);
    const [sData, cData, pData, tData] = await Promise.all([
      sRes.json(),
      cRes.json(),
      pRes.json(),
      tRes.json(),
    ]);
    if (sRes.ok) setSales(sData.sales || []);
    if (cRes.ok) setClients(cData.customers || []);
    if (pRes.ok) setProducts(pData.products || []);
    if (tRes.ok) setAccounts(tData.accounts || []);
    setLoading(false);
  }, [search, statusFilter, channelFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    const firstClient = clients[0];
    const firstProd = products[0];
    setForm({
      customerId: firstClient?.id || "",
      channel: "PHYSIQUE",
      status: "CONFIRMEE",
      purchasePurpose: firstClient?.purchasePurpose || "Construction",
      dueDate: "",
      discountAmount: "0",
      taxRate: "20",
      extraFees: "0",
      paymentMethod: "ESPECES",
      initialPayment: "0",
      cashAccountId: accounts[0]?.id || "",
      notes: "",
    });
    setLines(
      firstProd
        ? [{ productId: firstProd.id, quantity: 1, unitPrice: firstProd.salePrice }]
        : []
    );
    setError(null);
    setCreateOpen(true);
  };

  const subtotalPreview = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const taxablePreview = Math.max(0, subtotalPreview - Number(form.discountAmount || 0));
  const taxPreview = taxablePreview * (Number(form.taxRate || 0) / 100);
  const totalPreview = taxablePreview + taxPreview + Number(form.extraFees || 0);

  const handleCreateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          dueDate: form.dueDate || null,
          discountAmount: Number(form.discountAmount || 0),
          taxRate: Number(form.taxRate || 0),
          extraFees: Number(form.extraFees || 0),
          initialPayment: Number(form.initialPayment || 0),
          items: lines.map((l) => ({
            productId: l.productId,
            quantity: Number(l.quantity),
            unitPrice: Number(l.unitPrice),
            discount: 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Erreur création vente");
      else {
        setCreateOpen(false);
        loadAll();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (sale: SaleRecord, newStatus: string) => {
    if (
      !confirm(
        `Passer ${sale.reference} au statut "${SALE_STATUS_LABELS[newStatus]}" ?${
          !sale.stockDeducted && (newStatus === "CONFIRMEE" || newStatus === "LIVREE")
            ? " Cela décrémentera automatiquement le stock."
            : ""
        }`
      )
    )
      return;
    const res = await fetch(`/api/sales/${sale.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS", status: newStatus }),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Erreur");
    else loadAll();
  };

  const handleCancelSale = async (sale: SaleRecord) => {
    if (
      !confirm(
        `Annuler la vente ${sale.reference} ? L'historique sera conservé et le stock déduit sera restitué.`
      )
    )
      return;
    const res = await fetch(`/api/sales/${sale.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL" }),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Erreur");
    else loadAll();
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySale) return;
    const res = await fetch(`/api/sales/${paySale.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RECORD_PAYMENT",
        paymentAmount: Number(payAmount),
        paymentMethod: payMethod,
        cashAccountId: payAccountId || accounts[0]?.id,
      }),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Erreur paiement");
    else {
      setPaySale(null);
      loadAll();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Ventes, Devis & Facturation</h1>
          <p className="text-sm text-neutral-600">
            Commandes en ligne et ventes au comptoir, conversion de devis, paiements partiels et factures imprimables.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouvelle vente / devis
        </button>
      </div>

      {/* Filtres */}
      <div className="bg-white p-4 rounded-2xl border border-wood-100 flex flex-wrap gap-3 no-print">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher référence, client, motif..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 text-sm"
          />
        </div>
        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
        >
          <option value="">Tous les canaux</option>
          <option value="EN_LIGNE">En ligne (site web)</option>
          <option value="PHYSIQUE">En magasin (physique)</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
        >
          <option value="">Tous les statuts</option>
          {Object.entries(SALE_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Tableau */}
      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Référence / Date</th>
                <th className="px-4 py-3">Client & Motif</th>
                <th className="px-4 py-3">Canal</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Total TTC</th>
                <th className="px-4 py-3 text-right">Payé / Reste</th>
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
              ) : (
                sales.map((s) => {
                  const remaining = Math.max(0, s.totalAmount - s.paidAmount);
                  return (
                    <tr key={s.id} className="hover:bg-forest-50/40">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-xs text-forest-950">{s.reference}</p>
                        <p className="text-xs text-neutral-500">{formatDate(s.saleDate)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-neutral-900">{s.customer.name}</p>
                        {s.purchasePurpose && (
                          <p className="text-xs text-wood-700">{s.purchasePurpose}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            s.channel === "EN_LIGNE"
                              ? "bg-forest-100 text-forest-800"
                              : "bg-wood-100 text-wood-900"
                          }`}
                        >
                          {SALE_CHANNEL_LABELS[s.channel]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                            s.status === "LIVREE"
                              ? "bg-emerald-100 text-emerald-800"
                              : s.status === "CONFIRMEE"
                                ? "bg-blue-100 text-blue-800"
                                : s.status === "ANNULEE"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {SALE_STATUS_LABELS[s.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        {formatCurrency(s.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <p className="text-emerald-700 font-semibold">{formatCurrency(s.paidAmount)}</p>
                        {remaining > 0.01 && s.status !== "ANNULEE" && (
                          <p className="text-amber-700">Reste : {formatCurrency(remaining)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {s.status === "DEVIS" && (
                            <button
                              onClick={() => handleStatusChange(s, "CONFIRMEE")}
                              title="Convertir en vente confirmée"
                              className="p-1.5 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-800 cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {s.status === "CONFIRMEE" && (
                            <button
                              onClick={() => handleStatusChange(s, "LIVREE")}
                              title="Marquer comme livrée"
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {remaining > 0.01 && s.status !== "ANNULEE" && (
                            <button
                              onClick={() => {
                                setPaySale(s);
                                setPayAmount(String(remaining.toFixed(2)));
                                setPayAccountId(accounts[0]?.id || "");
                              }}
                              title="Enregistrer un paiement"
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setInvoiceSale(s)}
                            title="Facture / Reçu imprimable"
                            className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-700 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {s.status !== "ANNULEE" && (
                            <button
                              onClick={() => handleCancelSale(s)}
                              title="Annuler la vente"
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal création vente */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-forest-950">Nouvelle vente ou devis</h2>
              <button onClick={() => setCreateOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreateSale} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Client *</label>
                  <select
                    required
                    value={form.customerId}
                    onChange={(e) => {
                      const cli = clients.find((c) => c.id === e.target.value);
                      setForm({
                        ...form,
                        customerId: e.target.value,
                        purchasePurpose: cli?.purchasePurpose || form.purchasePurpose,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Canal</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    <option value="PHYSIQUE">En magasin</option>
                    <option value="EN_LIGNE">En ligne</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Statut initial</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    <option value="DEVIS">Devis (sans sortie stock)</option>
                    <option value="CONFIRMEE">Confirmée (déduit le stock)</option>
                    <option value="LIVREE">Livrée (déduit le stock)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Motif d&apos;achat</label>
                  <input
                    value={form.purchasePurpose}
                    onChange={(e) => setForm({ ...form, purchasePurpose: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Échéance</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
              </div>

              {/* Lignes produits */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-forest-950 uppercase">Produits</span>
                  <button
                    type="button"
                    onClick={() => {
                      const p = products[0];
                      if (p)
                        setLines([
                          ...lines,
                          { productId: p.id, quantity: 1, unitPrice: p.salePrice },
                        ]);
                    }}
                    className="text-xs font-semibold text-forest-700 hover:underline cursor-pointer"
                  >
                    + Ajouter une ligne
                  </button>
                </div>
                {lines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === e.target.value);
                        setLines(
                          lines.map((l, i) =>
                            i === idx
                              ? {
                                  ...l,
                                  productId: e.target.value,
                                  unitPrice: prod ? prod.salePrice : l.unitPrice,
                                }
                              : l
                          )
                        );
                      }}
                      className="col-span-6 px-2.5 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (Stock: {formatNumber(p.stockQuantity)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      value={line.quantity}
                      onChange={(e) =>
                        setLines(
                          lines.map((l, i) =>
                            i === idx ? { ...l, quantity: Number(e.target.value) } : l
                          )
                        )
                      }
                      className="col-span-2 px-2 py-2 rounded-lg border border-neutral-300 text-xs"
                      placeholder="Qté"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={line.unitPrice}
                      onChange={(e) =>
                        setLines(
                          lines.map((l, i) =>
                            i === idx ? { ...l, unitPrice: Number(e.target.value) } : l
                          )
                        )
                      }
                      className="col-span-3 px-2 py-2 rounded-lg border border-neutral-300 text-xs"
                      placeholder="Prix HT"
                    />
                    <button
                      type="button"
                      onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                      className="col-span-1 text-red-600 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Remise (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.discountAmount}
                    onChange={(e) => setForm({ ...form, discountAmount: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">TVA (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.taxRate}
                    onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Frais livr. (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.extraFees}
                    onChange={(e) => setForm({ ...form, extraFees: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Paiement initial (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.initialPayment}
                    onChange={(e) => setForm({ ...form, initialPayment: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-forest-50 border border-forest-100 flex justify-between items-center">
                <span className="text-sm font-semibold text-forest-900">Total TTC estimé</span>
                <span className="text-xl font-bold text-forest-950">
                  {formatCurrency(totalPreview)}
                </span>
              </div>

              {error && <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{error}</div>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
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

      {/* Modal paiement */}
      {paySale && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-forest-950 mb-3">
              Encaisser un paiement — {paySale.reference}
            </h2>
            <form onSubmit={handleRecordPayment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Montant encaissé (€) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mode de paiement</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Compte / Caisse</label>
                <select
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaySale(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-forest-900 text-white text-sm font-semibold cursor-pointer"
                >
                  Valider l&apos;encaissement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Facture / Reçu imprimable */}
      {invoiceSale && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full p-8">
            <div className="flex justify-between items-start border-b pb-5 mb-5">
              <div>
                <h2 className="text-2xl font-bold text-forest-950">LIGHT WOODS SAS</h2>
                <p className="text-xs text-neutral-500">
                  Négoce de Bois de Construction • Zone Industrielle Nord, Hangar A
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-wood-900">
                  {invoiceSale.status === "DEVIS" ? "DEVIS" : "FACTURE / REÇU"}
                </p>
                <p className="font-mono text-sm font-semibold">{invoiceSale.reference}</p>
                <p className="text-xs text-neutral-500">Date : {formatDate(invoiceSale.saleDate)}</p>
              </div>
            </div>

            <div className="mb-6 text-sm">
              <p className="text-xs font-bold text-neutral-500 uppercase">Client</p>
              <p className="font-bold text-neutral-900">{invoiceSale.customer.name}</p>
              <p className="text-neutral-600">{invoiceSale.customer.phone}</p>
              {invoiceSale.customer.address && (
                <p className="text-neutral-600">
                  {invoiceSale.customer.address} {invoiceSale.customer.city}
                </p>
              )}
              {invoiceSale.purchasePurpose && (
                <p className="text-xs text-wood-800 mt-1">
                  Projet : {invoiceSale.purchasePurpose}
                </p>
              )}
            </div>

            <table className="w-full text-sm mb-6">
              <thead>
                <tr className="border-b text-left text-xs text-neutral-500 uppercase">
                  <th className="py-2">Désignation</th>
                  <th className="py-2 text-right">Qté</th>
                  <th className="py-2 text-right">P.U. HT</th>
                  <th className="py-2 text-right">Total HT</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {invoiceSale.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 font-medium">{item.product.name}</td>
                    <td className="py-2 text-right">
                      {formatNumber(item.quantity)} {UNIT_LABELS[item.product.unit]}
                    </td>
                    <td className="py-2 text-right">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2 text-right font-semibold">{formatCurrency(item.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto max-w-xs space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Sous-total HT</span>
                <span>{formatCurrency(invoiceSale.subtotal)}</span>
              </div>
              {invoiceSale.discountAmount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Remise</span>
                  <span>-{formatCurrency(invoiceSale.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>TVA ({invoiceSale.taxRate}%)</span>
                <span>{formatCurrency(invoiceSale.taxAmount)}</span>
              </div>
              {invoiceSale.extraFees > 0 && (
                <div className="flex justify-between">
                  <span>Frais supplémentaires</span>
                  <span>{formatCurrency(invoiceSale.extraFees)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base border-t pt-2 text-forest-950">
                <span>Total TTC</span>
                <span>{formatCurrency(invoiceSale.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Déjà payé</span>
                <span>{formatCurrency(invoiceSale.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-amber-800 font-bold">
                <span>Reste à payer</span>
                <span>
                  {formatCurrency(Math.max(0, invoiceSale.totalAmount - invoiceSale.paidAmount))}
                </span>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3 no-print">
              <button
                onClick={() => setInvoiceSale(null)}
                className="px-4 py-2 rounded-lg border border-neutral-300 text-sm cursor-pointer"
              >
                Fermer
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-forest-900 text-white text-sm font-semibold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimer / PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
