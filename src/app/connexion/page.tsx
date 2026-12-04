"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

export default function ConnexionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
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
    <div className="min-h-screen grid lg:grid-cols-2 bg-white text-neutral-900">
      {/* Panneau gauche : Visuel plein cadre fidèle à la maquette */}
      <div
        className="hidden lg:flex relative bg-cover bg-center flex-col justify-between p-10 text-white"
        style={{ backgroundImage: "url('/images/hero-chantier.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/60" />

        <Link href="/" className="relative z-10 flex items-center gap-3 w-fit">
          <img
            src="/images/logo-light-woods.jpg"
            alt="Logo Light Woods"
            className="w-10 h-10 object-cover border border-white/40 bg-white"
          />
          <span className="text-lg font-extrabold tracking-tight text-white">
            Light Woods
          </span>
        </Link>

        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="text-4xl font-extrabold leading-tight">
            Trouvez le meilleur bois de construction
          </h2>
          <p className="text-sm text-neutral-200 leading-relaxed">
            Commandez directement auprès de fournisseurs vérifiés à Kinshasa et suivez
            vos livraisons en quelques clics.
          </p>
          <div className="flex items-center gap-2 pt-3">
            <span className="w-8 h-1 bg-white block" />
            <span className="w-1.5 h-1 bg-white/50 block" />
            <span className="w-1.5 h-1 bg-white/50 block" />
          </div>
        </div>
      </div>

      {/* Panneau droit : Formulaire de connexion épuré sur fond blanc */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-white">
        {/* Barre supérieure */}
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:hidden flex items-center gap-2">
            <img
              src="/images/logo-light-woods.jpg"
              alt="Logo Light Woods"
              className="w-9 h-9 object-cover border border-neutral-200"
            />
            <span className="font-extrabold text-wood-950">Light Woods</span>
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-semibold text-neutral-600 hover:text-forest-700"
            >
              Marketplace
            </Link>
            <Link
              href="/inscription"
              className="px-5 py-2 bg-neutral-950 hover:bg-forest-800 text-white text-xs font-semibold transition"
            >
              S&apos;inscrire
            </Link>
          </div>
        </div>

        {/* Formulaire centré */}
        <div className="max-w-sm w-full mx-auto my-auto py-10 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight">
              Bon retour sur Light Woods !
            </h1>
            <p className="text-xs text-neutral-500">
              Connectez-vous à votre compte acheteur, vendeur ou administrateur.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Votre adresse e-mail
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@entreprise.cd"
                className="w-full px-3.5 py-2.5 border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-950"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-neutral-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-forest-700"
                />
                Se souvenir de moi
              </label>
              <Link href="/contact" className="text-neutral-500 hover:text-forest-700">
                Mot de passe oublié ?
              </Link>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-neutral-950 hover:bg-forest-800 text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Connexion en cours..." : "Se connecter"}
            </button>
          </form>

          <p className="text-center text-xs text-neutral-500 pt-4">
            Vous n&apos;avez pas encore de compte ?{" "}
            <Link href="/inscription" className="text-forest-700 font-bold hover:underline">
              S&apos;inscrire
            </Link>
          </p>
        </div>

        <div className="text-center text-[11px] text-neutral-400">
          © 2026 Light Woods SARL — Kinshasa, RDC
        </div>
      </div>
    </div>
  );
}
