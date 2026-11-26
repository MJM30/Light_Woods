"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, PackageCheck, CreditCard, XCircle, X, Trash2 } from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  UNIT_LABELS,
} from "@/lib/format";

interface PurchaseRecord {
  id: string;
  reference: string;
  status: string;
  orderDate: string;
  dueDate: string | null;
  totalAmount: number;
  paidAmount: number;
  supplier: { id: string; name: string };
  items: {
    id: string;
    orderedQty: number;
    receivedQty: number;
    unitCost: number;
    totalCost: number;
    product: { id: string; name: string; unit: string };
  }[];
}

export default function AchatsPage() {
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [products, setProducts] = useState<{ id: string; name: string; purchasePrice: number }[]>([]);
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    supplierId: "",
    status: "COMMANDEE",
    dueDate: "",
    extraFees: "0",
    notes: "",
  });
  const [lines, setLines] = useState<{ productId: string; orderedQty: number; unitCost: number }[]>([]);
  const [saving, setSaving] = useState(false);

  // Modal réception partielle
  const [receivePurchase, setReceivePurchase] = useState<PurchaseRecord | null>(null);
  const [recQtys, setRecQtys] = useState<Record<string, number>>({});

  // Modal paiement fournisseur
  const [payPurchase, setPayPurchase] = useState<PurchaseRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("VIREMENT");
  const [payAccountId, setPayAccountId] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [pRes, sRes, prRes, tRes] = await Promise.all([
      fetch("/api/purchases"),
      fetch("/api/suppliers"),
      fetch("/api/products"),
      fetch("/api/treasury"),
    ]);
    const [pData, sData, prData, tData] = await Promise.all([
      pRes.json(),
      sRes.json(),
      prRes.json(),
      tRes.json(),
    ]);
    if (pRes.ok) setPurchases(pData.purchases || []);
    if (sRes.ok) setSuppliers(sData.suppliers || []);
    if (prRes.ok) setProducts(prData.products || []);
    if (tRes.ok) setAccounts(tData.accounts || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          dueDate: form.dueDate || null,
          extraFees: Number(form.extraFees || 0),
          items: lines,
        }),
      });
      if (res.ok) {
        setCreateOpen(false);
        loadAll();
      } else {
        const d = await res.json();
        alert(d.error || "Erreur");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePurchase) return;
    const receptions = Object.entries(recQtys).map(([itemId, quantityReceivedNow]) => ({
      itemId,
      quantityReceivedNow: Number(quantityReceivedNow),
    }));
    const res = await fetch(`/api/purchases/${receivePurchase.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RECEIVE", receptions }),
    });
    if (res.ok) {
      setReceivePurchase(null);
      loadAll();
    } else {
      const d = await res.json();
      alert(d.error || "Erreur réception");
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payPurchase) return;
    const res = await fetch(`/api/purchases/${payPurchase.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RECORD_PAYMENT",
        paymentAmount: Number(payAmount),
        paymentMethod: payMethod,
        cashAccountId: payAccountId || accounts[0]?.id,
      }),
    });
    if (res.ok) {
      setPayPurchase(null);
      loadAll();
    } else {
      const d = await res.json();
      alert(d.error || "Erreur paiement");
    }
  };

  const handleCancel = async (p: PurchaseRecord) => {
    if (!confirm(`Annuler la commande fournisseur ${p.reference} ?`)) return;
    await fetch(`/api/purchases/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL" }),
    });
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Achats & Réceptions fournisseurs</h1>
          <p className="text-sm text-neutral-600">
            Commandes scieries, réceptions partielles ou complètes avec entrée automatique en stock, et règlements fournisseurs.
          </p>
        </div>
        <button
          onClick={() => {
            setForm({
              supplierId: suppliers[0]?.id || "",
              status: "COMMANDEE",
              dueDate: "",
              extraFees: "0",
              notes: "",
            });
            setLines(
              products[0]
                ? [{ productId: products[0].id, orderedQty: 10, unitCost: products[0].purchasePrice }]
                : []
            );
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouvel achat
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Réf. / Date</th>
                <th className="px-4 py-3">Fournisseur</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Payé / Reste</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                    Chargement...
                  </td>
                </tr>
              ) : (
                purchases.map((p) => {
                  const remaining = Math.max(0, p.totalAmount - p.paidAmount);
                  return (
                    <tr key={p.id} className="hover:bg-forest-50/40">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-xs">{p.reference}</p>
                        <p className="text-xs text-neutral-500">{formatDate(p.orderDate)}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold">{p.supplier.name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-wood-100 text-wood-900">
                          {PURCHASE_STATUS_LABELS[p.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        {formatCurrency(p.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <p className="text-emerald-700 font-semibold">{formatCurrency(p.paidAmount)}</p>
                        {remaining > 0.01 && p.status !== "ANNULEE" && (
                          <p className="text-red-700">Dû : {formatCurrency(remaining)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {p.status !== "RECUE" && p.status !== "ANNULEE" && (
                            <button
                              onClick={() => {
                                setReceivePurchase(p);
                                const init: Record<string, number> = {};
                                p.items.forEach((i) => {
                                  init[i.id] = Math.max(0, i.orderedQty - i.receivedQty);
                                });
                                setRecQtys(init);
                              }}
                              title="Enregistrer une réception"
                              className="p-1.5 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-800 cursor-pointer"
                            >
                              <PackageCheck className="w-4 h-4" />
                            </button>
                          )}
                          {remaining > 0.01 && p.status !== "ANNULEE" && (
                            <button
                              onClick={() => {
                                setPayPurchase(p);
                                setPayAmount(String(remaining.toFixed(2)));
                                setPayAccountId(accounts[0]?.id || "");
                              }}
                              title="Payer le fournisseur"
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                          )}
                          {p.status !== "ANNULEE" && (
                            <button
                              onClick={() => handleCancel(p)}
                              title="Annuler"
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

      {/* Modal création achat */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-forest-950">Nouvelle commande fournisseur</h2>
              <button onClick={() => setCreateOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Fournisseur *</label>
                  <select
                    required
                    value={form.supplierId}
                    onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Statut</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    <option value="BROUILLON">Brouillon</option>
                    <option value="COMMANDEE">Commandée</option>
                    <option value="RECUE">Reçue (entre en stock)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs font-bold uppercase text-forest-950">Produits commandés</span>
                  <button
                    type="button"
                    onClick={() => {
                      const p = products[0];
                      if (p)
                        setLines([
                          ...lines,
                          { productId: p.id, orderedQty: 10, unitCost: p.purchasePrice },
                        ]);
                    }}
                    className="text-xs font-semibold text-forest-700 cursor-pointer"
                  >
                    + Ajouter ligne
                  </button>
                </div>
                {lines.map((l, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={l.productId}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === e.target.value);
                        setLines(
                          lines.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  productId: e.target.value,
                                  unitCost: prod ? prod.purchasePrice : row.unitCost,
                                }
                              : row
                          )
                        );
                      }}
                      className="col-span-6 px-2.5 py-2 rounded-lg border border-neutral-300 text-xs bg-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="any"
                      value={l.orderedQty}
                      onChange={(e) =>
                        setLines(
                          lines.map((row, i) =>
                            i === idx ? { ...row, orderedQty: Number(e.target.value) } : row
                          )
                        )
                      }
                      className="col-span-2 px-2 py-2 rounded-lg border border-neutral-300 text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={l.unitCost}
                      onChange={(e) =>
                        setLines(
                          lines.map((row, i) =>
                            i === idx ? { ...row, unitCost: Number(e.target.value) } : row
                          )
                        )
                      }
                      className="col-span-3 px-2 py-2 rounded-lg border border-neutral-300 text-xs"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Frais transport (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.extraFees}
                    onChange={(e) => setForm({ ...form, extraFees: e.target.value })}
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

              <div className="flex justify-end gap-2 pt-2">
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
                  {saving ? "Enregistrement..." : "Créer la commande"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal réception partielle / complète */}
      {receivePurchase && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
            <h2 className="text-lg font-bold text-forest-950 mb-3">
              Réceptionner — {receivePurchase.reference}
            </h2>
            <form onSubmit={handleReceive} className="space-y-3">
              {receivePurchase.items.map((item) => {
                const rem = Math.max(0, item.orderedQty - item.receivedQty);
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-wood-50">
                    <div className="text-xs">
                      <p className="font-bold text-neutral-900">{item.product.name}</p>
                      <p className="text-neutral-500">
                        Commandé : {formatNumber(item.orderedQty)} • Déjà reçu :{" "}
                        {formatNumber(item.receivedQty)} {UNIT_LABELS[item.product.unit]}
                      </p>
                    </div>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      max={rem}
                      value={recQtys[item.id] ?? 0}
                      onChange={(e) =>
                        setRecQtys({ ...recQtys, [item.id]: Number(e.target.value) })
                      }
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-neutral-300 text-sm text-right"
                    />
                  </div>
                );
              })}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setReceivePurchase(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-forest-900 text-white text-sm font-semibold cursor-pointer"
                >
                  Valider l&apos;entrée en stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal paiement fournisseur */}
      {payPurchase && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-forest-950 mb-3">
              Paiement fournisseur — {payPurchase.reference}
            </h2>
            <form onSubmit={handlePay} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Montant payé (€) *</label>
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
                <label className="block text-xs font-semibold mb-1">Compte débité</label>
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
                  onClick={() => setPayPurchase(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-forest-900 text-white text-sm font-semibold cursor-pointer"
                >
                  Enregistrer le paiement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
