"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Store, UserCheck, ArrowLeft } from "lucide-react";

export default function InscriptionPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"ACHETEUR" | "VENDEUR">("VENDEUR");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    tradeName: "",
    legalName: "",
    phone: "",
    address: "",
    city: "Kinshasa",
    country: "RDC",
    deliveryZones: "Kinshasa, Kongo Central",
    verificationInfo: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountType, ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'inscription.");
      } else {
        router.push(accountType === "VENDEUR" ? "/vendeur" : "/acheteur");
        router.refresh();
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-wood-950 flex items-center justify-center p-4 py-10">
      <div className="bg-white max-w-2xl w-full p-8 border border-neutral-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo-light-woods.jpg"
              alt="Logo Light Woods"
              className="w-11 h-11 object-cover border border-wood-100"
            />
            <div>
              <h1 className="text-xl font-bold text-wood-950 leading-none">
                Créer un compte Light Woods
              </h1>
              <p className="text-xs text-forest-700 font-semibold mt-0.5">
                Marketplace Multi-Entreprises du Bois de Construction
              </p>
            </div>
          </div>
          <Link
            href="/marketplace"
            className="text-xs font-semibold text-neutral-600 hover:text-forest-700 inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Marketplace
          </Link>
        </div>

        {/* Sélecteur de type de compte */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setAccountType("VENDEUR")}
            className={`p-4 border text-left transition cursor-pointer ${
              accountType === "VENDEUR"
                ? "border-forest-700 bg-forest-50"
                : "border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            <Store className="w-5 h-5 text-forest-700 mb-1.5" />
            <p className="font-bold text-sm text-wood-950">Entreprise Vendeuse</p>
            <p className="text-xs text-neutral-600 mt-0.5">
              Ouvrez votre boutique, publiez vos bois et gérez vos commandes.
            </p>
          </button>
          <button
            type="button"
            onClick={() => setAccountType("ACHETEUR")}
            className={`p-4 border text-left transition cursor-pointer ${
              accountType === "ACHETEUR"
                ? "border-forest-700 bg-forest-50"
                : "border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            <UserCheck className="w-5 h-5 text-wood-800 mb-1.5" />
            <p className="font-bold text-sm text-wood-950">Acheteur Pro / Particulier</p>
            <p className="text-xs text-neutral-600 mt-0.5">
              Commandez auprès des vendeurs et suivez vos livraisons.
            </p>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Nom complet / Contact *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 text-sm"
                placeholder="Ex: Bienvenu Bokolo"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Adresse e-mail *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Mot de passe (6+ car.) *</label>
              <input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 text-sm"
              />
            </div>
          </div>

          {accountType === "VENDEUR" && (
            <div className="pt-4 border-t border-neutral-200 space-y-3.5">
              <p className="text-xs font-bold uppercase text-forest-800">
                Informations de votre boutique (soumises à vérification Light Woods)
              </p>
              <div className="grid sm:grid-cols-2 gap-3.5">
                <input
                  required
                  placeholder="Nom commercial *"
                  value={form.tradeName}
                  onChange={(e) => setForm({ ...form, tradeName: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  required
                  placeholder="Raison sociale (SARL, SARLU...) *"
                  value={form.legalName}
                  onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  required
                  placeholder="Téléphone (+243...) *"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  required
                  placeholder="Ville *"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  placeholder="Pays"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  placeholder="Zones de livraison"
                  value={form.deliveryZones}
                  onChange={(e) => setForm({ ...form, deliveryZones: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  placeholder="Adresse physique"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm sm:col-span-2"
                />
                <input
                  placeholder="Informations de vérification (RCCM, Id. Nat., Impôt)"
                  value={form.verificationInfo}
                  onChange={(e) => setForm({ ...form, verificationInfo: e.target.value })}
                  className="px-3 py-2 border border-neutral-300 text-sm sm:col-span-2"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Description de votre entreprise et spécialités bois..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 text-sm"
              />
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-forest-700 hover:bg-forest-800 text-white text-sm font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60"
          >
            {loading
              ? "Création du compte..."
              : accountType === "VENDEUR"
                ? "Ouvrir ma boutique vendeur"
                : "Créer mon compte acheteur"}
          </button>

          <p className="text-center text-xs text-neutral-600 pt-2">
            Déjà inscrit ?{" "}
            <Link href="/connexion" className="text-forest-700 font-bold hover:underline">
              Se connecter
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
