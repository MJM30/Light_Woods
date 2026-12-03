"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trees, Lock, ArrowLeft } from "lucide-react";

export default function ConnexionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@lightwoods.cd");
  const [password, setPassword] = useState("LightWoods2026!");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Échec de la connexion.");
      } else {
        const role = data.user?.role;
        const target =
          role === "VENDEUR" ? "/vendeur" : role === "ACHETEUR" ? "/acheteur" : "/dashboard";
        router.push(target);
        router.refresh();
      }
    } catch {
      setError("Erreur de communication avec le serveur.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-forest-950 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo-light-woods.jpg"
              alt="Logo Light Woods"
              className="w-11 h-11 rounded-full object-cover border border-wood-100"
            />
            <div>
              <h1 className="text-xl font-bold text-wood-950 leading-none">
                Light Woods
              </h1>
              <p className="text-xs text-forest-700 font-semibold mt-0.5">
                Espace de gestion ERP
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="text-xs font-medium text-neutral-500 hover:text-forest-800 inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Site public
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Adresse e-mail professionnelle
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-forest-900 hover:bg-forest-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            {loading ? "Connexion en cours..." : "Se connecter"}
          </button>
        </form>

        <div className="mt-6 p-4 rounded-xl bg-wood-50 border border-wood-100 text-xs text-neutral-700 space-y-1.5">
          <p className="font-bold text-wood-900">
            Comptes de démonstration (mot de passe : LightWoods2026!) :
          </p>
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {[
              { label: "Admin (Light)", mail: "admin@lightwoods.cd" },
              { label: "Vendeur (Scierie Équateur)", mail: "vendeur@equateur-bois.cd" },
              { label: "Acheteur (J.-P. Kasongo)", mail: "acheteur@lightwoods.cd" },
              { label: "Gestionnaire (Grace Kabila)", mail: "gestion@lightwoods.cd" },
            ].map((acc) => (
              <button
                key={acc.mail}
                type="button"
                onClick={() => {
                  setEmail(acc.mail);
                  setPassword("LightWoods2026!");
                }}
                className="text-left px-2.5 py-1.5 rounded-lg bg-white border border-wood-200 hover:border-forest-500 transition cursor-pointer"
              >
                <span className="font-semibold text-forest-900 block">
                  {acc.label}
                </span>
                <span className="text-[11px] text-neutral-500 truncate block">
                  {acc.mail}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
