"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, ArrowUpRight, ArrowDownRight, Wallet, X } from "lucide-react";
import {
  formatCurrency,
  formatDate,
  CASH_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/format";

interface CashAccount {
  id: string;
  name: string;
  type: string;
  balance: number;
}

interface CashTx {
  id: string;
  reference: string;
  type: string;
  category: string;
  amount: number;
  paymentMethod: string;
  transactionDate: string;
  note: string | null;
  account: { name: string };
  sale: { reference: string } | null;
  purchase: { reference: string } | null;
}

export default function TresoreriePage() {
  const [accounts, setAccounts] = useState<CashAccount[]>([]);
  const [transactions, setTransactions] = useState<CashTx[]>([]);
  const [summary, setSummary] = useState({ totalIn: 0, totalOut: 0, netFlow: 0, totalBalance: 0 });
  const [typeFilter, setTypeFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    accountId: "",
    type: "SORTIE",
    category: "DEPENSE_DIVERSE",
    amount: "",
    paymentMethod: "ESPECES",
    note: "",
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (typeFilter) params.set("type", typeFilter);
    const res = await fetch(`/api/treasury?${params.toString()}`);
    const data = await res.json();
    if (res.ok) {
      setAccounts(data.accounts || []);
      setTransactions(data.transactions || []);
      setSummary(data.summary || { totalIn: 0, totalOut: 0, netFlow: 0, totalBalance: 0 });
      if (data.accounts?.[0] && !form.accountId) {
        setForm((f) => ({ ...f, accountId: data.accounts[0].id }));
      }
    }
  }, [typeFilter, form.accountId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/treasury", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm((f) => ({ ...f, amount: "", note: "" }));
      loadData();
    } else {
      const d = await res.json();
      alert(d.error || "Erreur");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Gestion de la trésorerie</h1>
          <p className="text-sm text-neutral-600">
            Soldes par caisse et compte bancaire, encaissements, paiements fournisseurs et dépenses diverses.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-semibold w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouveau mouvement
        </button>
      </div>

      {/* Comptes */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {accounts.map((acc) => (
          <div key={acc.id} className="bg-white rounded-2xl border border-wood-100 p-4 shadow-xs">
            <div className="flex items-center justify-between text-forest-700">
              <span className="text-xs font-semibold text-neutral-500">{acc.name}</span>
              <Wallet className="w-4 h-4" />
            </div>
            <p className="text-xl font-bold text-forest-950 mt-2">{formatCurrency(acc.balance)}</p>
            <p className="text-[11px] text-wood-700 mt-0.5">{acc.type}</p>
          </div>
        ))}
        <div className="bg-forest-900 text-white rounded-2xl p-4 shadow-xs">
          <span className="text-xs font-semibold text-forest-200">Total Trésorerie</span>
          <p className="text-xl font-bold mt-2">{formatCurrency(summary.totalBalance)}</p>
          <p className="text-[11px] text-forest-200 mt-0.5">
            Entrées : {formatCurrency(summary.totalIn)} • Sorties : {formatCurrency(summary.totalOut)}
          </p>
        </div>
      </div>

      {/* Filtre & Journal */}
      <div className="bg-white rounded-2xl border border-wood-100 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-wood-100 flex items-center justify-between">
          <h2 className="font-bold text-forest-950 text-base">Journal des mouvements</h2>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs bg-white"
          >
            <option value="">Entrées & Sorties</option>
            <option value="ENTREE">Entrées uniquement</option>
            <option value="SORTIE">Sorties uniquement</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-wood-50/80 border-b border-wood-100 text-left text-xs text-neutral-600 uppercase">
              <tr>
                <th className="px-4 py-3">Date / Réf.</th>
                <th className="px-4 py-3">Compte</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Note / Origine</th>
                <th className="px-4 py-3 text-right">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-forest-50/40">
                  <td className="px-4 py-3">
                    <p className="text-xs text-neutral-500">{formatDate(t.transactionDate)}</p>
                    <p className="font-mono text-xs font-semibold">{t.reference}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">{t.account.name}</td>
                  <td className="px-4 py-3 text-xs">{CASH_CATEGORY_LABELS[t.category] || t.category}</td>
                  <td className="px-4 py-3 text-xs">{PAYMENT_METHOD_LABELS[t.paymentMethod]}</td>
                  <td className="px-4 py-3 text-xs text-neutral-700">
                    {t.note || "—"}
                    {t.sale && <span className="ml-1.5 font-mono text-forest-800">[{t.sale.reference}]</span>}
                    {t.purchase && <span className="ml-1.5 font-mono text-wood-800">[{t.purchase.reference}]</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-bold">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        t.type === "ENTREE" ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {t.type === "ENTREE" ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                      {t.type === "ENTREE" ? "+" : "-"}
                      {formatCurrency(t.amount)}
                    </span>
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
              <h2 className="text-lg font-bold text-forest-950">Enregistrer un mouvement</h2>
              <button onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Compte / Caisse *</label>
                <select
                  required
                  value={form.accountId}
                  onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Sens</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    <option value="SORTIE">Sortie (Dépense)</option>
                    <option value="ENTREE">Entrée (Encaissement)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Montant (€) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Catégorie</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {Object.entries(CASH_CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mode</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm bg-white"
                  >
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Motif / Note *</label>
                <input
                  required
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Ex: Carburant camion, loyer dépôt, remboursement..."
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-sm"
                />
              </div>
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
                  className="px-5 py-2 rounded-lg bg-forest-900 text-white text-sm font-semibold cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
