"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Clock, Phone, Mail, Truck, CheckCircle2, ArrowRight } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      {/* Section 1 : Hero Contact */}
      <section
        className="relative bg-cover bg-center py-16 lg:py-24 text-white"
        style={{ backgroundImage: "url('/images/hero-charpente.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-forest-700 text-white text-xs font-bold uppercase tracking-widest">
            Contact & Dépôts en RDC
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            Contactez l&apos;Équipe <span className="text-wood-300">Light Woods</span> à
            Kinshasa
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 max-w-2xl">
            Demande de devis, disponibilité d&apos;une essence congolaise ou organisation
            d&apos;une livraison chantier : nos conseillers vous répondent rapidement.
          </p>
        </div>
      </section>

      {/* Section 2 : Formulaire de contact & Coordonnées directes */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 border border-neutral-200 p-6 sm:p-8 bg-white">
            <h2 className="text-xl font-bold text-wood-950 mb-4">
              Envoyez-nous un message
            </h2>
            {sent ? (
              <div className="p-6 bg-forest-50 border border-forest-200 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-forest-700 mx-auto" />
                <p className="font-bold text-wood-950">Message envoyé avec succès !</p>
                <p className="text-sm text-neutral-600">
                  Notre équipe commerciale à Kinshasa vous recontactera sous 24h ouvrées.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
                className="space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    required
                    placeholder="Nom complet ou entreprise *"
                    className="px-3.5 py-2.5 border border-neutral-300 text-sm"
                  />
                  <input
                    required
                    placeholder="Téléphone (+243...) *"
                    className="px-3.5 py-2.5 border border-neutral-300 text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Adresse e-mail *"
                    className="px-3.5 py-2.5 border border-neutral-300 text-sm"
                  />
                  <input
                    placeholder="Objet (Devis, Livraison, Stock...)"
                    className="px-3.5 py-2.5 border border-neutral-300 text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={4}
                  placeholder="Décrivez votre besoin (essences, sections, quantités, commune ou province de livraison)..."
                  className="w-full px-3.5 py-2.5 border border-neutral-300 text-sm"
                />
                <button
                  type="submit"
                  className="px-7 py-3 bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold uppercase tracking-wide cursor-pointer"
                >
                  Envoyer le message
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 bg-wood-50 border border-wood-100 space-y-3">
              <h3 className="font-bold text-wood-950 text-base">Service Commercial RDC</h3>
              <p className="flex items-center gap-2 text-sm text-neutral-700">
                <Phone className="w-4 h-4 text-forest-700" /> +243 81 000 18 40
              </p>
              <p className="flex items-center gap-2 text-sm text-neutral-700">
                <Mail className="w-4 h-4 text-forest-700" /> contact@lightwoods.cd
              </p>
              <p className="flex items-center gap-2 text-sm text-neutral-700">
                <Clock className="w-4 h-4 text-wood-700" /> Lun – Sam : 07h30 – 17h30
              </p>
            </div>

            <div className="p-6 bg-forest-50 border border-forest-200 space-y-2">
              <Truck className="w-6 h-6 text-forest-700" />
              <h3 className="font-bold text-wood-950 text-base">Livraison Express Kinshasa & Provinces</h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Expédition en 24h-48h sur Kinshasa et le Kongo Central, et logistique
                organisée vers Lubumbashi, Goma et Kisangani.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 : Nos 2 Dépôts à Kinshasa */}
      <section className="py-16 bg-neutral-50 border-y border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">Nos Dépôts & Horaires en RDC</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white border border-neutral-200 p-6 space-y-3">
              <span className="px-2.5 py-1 bg-forest-100 text-forest-900 text-xs font-bold uppercase">
                Siège & Charpente
              </span>
              <h3 className="text-lg font-bold text-wood-950">Dépôt Principal Limete</h3>
              <p className="text-sm text-neutral-600 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-forest-700" />
                Avenue des Poids Lourds, Limete Industriel — Kinshasa, RDC
              </p>
              <p className="text-xs text-neutral-500">
                Lun – Ven : 07h30 – 17h30 • Sam : 08h00 – 13h00
              </p>
            </div>
            <div className="bg-white border border-neutral-200 p-6 space-y-3">
              <span className="px-2.5 py-1 bg-wood-100 text-wood-900 text-xs font-bold uppercase">
                Panneaux, Coffrage & Bois Nobles
              </span>
              <h3 className="text-lg font-bold text-wood-950">Parc Bois Ngaliema</h3>
              <p className="text-sm text-neutral-600 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-forest-700" />
                Route de Matadi, Ngaliema — Kinshasa, RDC
              </p>
              <p className="text-xs text-neutral-500">
                Lun – Ven : 07h30 – 17h30 • Sam : 08h00 – 13h00
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4 : CTA Catalogue */}
      <section className="py-14 bg-wood-950 text-white text-center">
        <div className="max-w-3xl mx-auto px-4 space-y-4">
          <h2 className="text-2xl font-bold">Vous souhaitez commander directement ?</h2>
          <p className="text-sm text-neutral-300">
            Parcourez notre catalogue de bois congolais en ligne et validez votre panier.
          </p>
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-2 px-7 py-3 bg-forest-700 hover:bg-forest-600 text-white text-xs font-bold uppercase tracking-wide"
          >
            Voir le catalogue <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
