"use client";

import { useEffect, useState, useCallback } from "react";
import { Shield, Warehouse as WarehouseIcon, Wallet, History } from "lucide-react";
import { formatCurrency, formatDateTime, ROLE_LABELS } from "@/lib/format";

interface SettingsData {
  users: { id: string; name: string; email: string; role: string; isActive: boolean }[];
  warehouses: { id: string; name: string; location: string | null }[];
  cashAccounts: { id: string; name: string; type: string; balance: number }[];
  auditLogs: {
    id: string;
    action: string;
    entityType: string;
    details: string | null;
    createdAt: string;
    user: { name: string } | null;
  }[];
}

export default function ParametresPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "GESTIONNAIRE" });
  const [newWarehouse, setNewWarehouse] = useState({ name: "", location: "" });
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/settings");
    const json = await res.json();
    if (res.ok) setData(json);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "USER", ...newUser }),
    });
    const d = await res.json();
    if (!res.ok) setMessage(d.error || "Erreur");
    else {
      setNewUser({ name: "", email: "", password: "", role: "GESTIONNAIRE" });
      setMessage("Utilisateur créé avec succès.");
      load();
    }
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "WAREHOUSE", ...newWarehouse }),
    });
    const d = await res.json();
    if (!res.ok) setMessage(d.error || "Erreur");
    else {
      setNewWarehouse({ name: "", location: "" });
      setMessage("Dépôt ajouté avec succès.");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Paramètres & Sécurité</h1>
        <p className="text-sm text-neutral-600">
          Utilisateurs et rôles (Admin, Gestionnaire, Caissier, Lecteur), dépôts, comptes et journal d&apos;audit.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-forest-50 border border-forest-200 text-forest-900 text-sm">
          {message}
        </div>
      )}

      {data && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Utilisateurs */}
          <div className="bg-white rounded-2xl border border-wood-100 p-5 space-y-4">
            <h2 className="font-bold text-forest-950 flex items-center gap-2">
              <Shield className="w-4 h-4 text-forest-700" />
              Utilisateurs & Rôles
            </h2>
            <div className="space-y-2">
              {data.users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-sm"
                >
                  <div>
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-xs text-neutral-500">{u.email}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-forest-100 text-forest-900">
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateUser} className="pt-3 border-t space-y-2.5">
              <p className="text-xs font-bold text-neutral-600 uppercase">Ajouter un utilisateur (Admin)</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Nom complet"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="E-mail"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="Mot de passe (6+ car.)"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs bg-white"
                >
                  {Object.entries(ROLE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-forest-900 text-white text-xs font-semibold cursor-pointer"
              >
                Créer l&apos;utilisateur
              </button>
            </form>
          </div>

          {/* Dépôts & Comptes */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-wood-100 p-5 space-y-3">
              <h2 className="font-bold text-forest-950 flex items-center gap-2">
                <WarehouseIcon className="w-4 h-4 text-wood-700" />
                Dépôts de bois
              </h2>
              {data.warehouses.map((w) => (
                <div key={w.id} className="p-2.5 rounded-xl bg-wood-50/70 text-sm">
                  <p className="font-semibold">{w.name}</p>
                  <p className="text-xs text-neutral-500">{w.location || "—"}</p>
                </div>
              ))}
              <form onSubmit={handleCreateWarehouse} className="pt-2 border-t flex gap-2">
                <input
                  required
                  placeholder="Nom du dépôt"
                  value={newWarehouse.name}
                  onChange={(e) => setNewWarehouse({ ...newWarehouse, name: e.target.value })}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-neutral-300 text-xs"
                />
                <input
                  placeholder="Adresse / Zone"
                  value={newWarehouse.location}
                  onChange={(e) => setNewWarehouse({ ...newWarehouse, location: e.target.value })}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-neutral-300 text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-forest-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Ajouter
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-wood-100 p-5 space-y-2.5">
              <h2 className="font-bold text-forest-950 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-forest-700" />
                Caisses & Comptes configurés
              </h2>
              {data.cashAccounts.map((a) => (
                <div key={a.id} className="flex justify-between p-2.5 rounded-xl bg-neutral-50 text-sm">
                  <span>{a.name}</span>
                  <span className="font-bold text-forest-900">{formatCurrency(a.balance)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Journal d'audit */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-wood-100 p-5">
            <h2 className="font-bold text-forest-950 flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-forest-700" />
              Journal d&apos;audit des actions importantes
            </h2>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-wood-50/80 border-b text-left text-neutral-600 uppercase">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Utilisateur</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Entité</th>
                    <th className="px-3 py-2">Détails</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2 text-neutral-500">{formatDateTime(log.createdAt)}</td>
                      <td className="px-3 py-2 font-medium">{log.user?.name || "Système / Public"}</td>
                      <td className="px-3 py-2 font-mono font-bold text-forest-800">{log.action}</td>
                      <td className="px-3 py-2">{log.entityType}</td>
                      <td className="px-3 py-2 text-neutral-700">{log.details || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
