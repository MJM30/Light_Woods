import Link from "next/link";
import { MapPin, Clock, Phone, Truck, PackageCheck, Forklift, ArrowRight } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function DepotsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      {/* Section 1 : Hero Nos Dépôts — Image en arrière-plan plein cadre */}
      <section
        className="relative bg-cover bg-center py-16 lg:py-24 text-white"
        style={{ backgroundImage: "url('/images/hero-charpente.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-forest-700 text-white text-xs font-bold uppercase tracking-widest">
            Logistique & Retrait Comptoir
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            Nos <span className="text-wood-300">Dépôts de Bois</span> & Plateformes
            Logistiques
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 max-w-2xl">
            Deux parcs à bois accessibles aux poids lourds et utilitaires, avec retrait
            immédiat au comptoir et livraison directe sur vos chantiers en 24h-48h.
          </p>
        </div>
      </section>

      {/* Section 2 : Nos 2 Dépôts Détaillés */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">
            Implantations & Horaires d&apos;Ouverture
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-neutral-200 overflow-hidden bg-white">
              <div className="h-56 bg-wood-100">
                <img
                  src="/images/hero-charpente.jpg"
                  alt="Dépôt Principal Nord"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-3">
                <span className="px-2.5 py-1 rounded-full bg-forest-100 text-forest-900 text-xs font-bold">
                  Siège & Charpente
                </span>
                <h3 className="text-xl font-bold text-wood-950">Dépôt Principal Nord</h3>
                <p className="text-sm text-neutral-600">
                  Spécialisé en bois de charpente C24, madriers, chevrons, poutres chêne
                  massif et voliges séchées sous hangar ventilé.
                </p>
                <div className="pt-2 space-y-1.5 text-sm text-neutral-700">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-forest-700" />
                    Zone Industrielle Nord, Hangar A — 69000 Lyon
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-wood-700" />
                    Lun – Ven : 07h00 – 18h00 • Sam : 08h00 – 12h30
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-forest-700" />
                    +33 4 72 00 18 40
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-200 overflow-hidden bg-white">
              <div className="h-56 bg-wood-100">
                <img
                  src="/images/bois-panneaux.jpg"
                  alt="Parc Bois Sud"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-3">
                <span className="px-2.5 py-1 rounded-full bg-wood-100 text-wood-900 text-xs font-bold">
                  Panneaux, Coffrage & Exotiques
                </span>
                <h3 className="text-xl font-bold text-wood-950">Parc Bois Sud</h3>
                <p className="text-sm text-neutral-600">
                  Dédié aux planches de coffrage, contreplaqués marins Okoumé, bois
                  exotiques Iroko et showroom terrasses.
                </p>
                <div className="pt-2 space-y-1.5 text-sm text-neutral-700">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-forest-700" />
                    Route des Scieries, Parc 12 — 38000 Grenoble
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-wood-700" />
                    Lun – Ven : 07h30 – 17h30 • Sam : 08h30 – 12h00
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-forest-700" />
                    +33 4 76 00 24 90
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 : Services sur Place */}
      <section className="py-14 bg-wood-50 border-y border-wood-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">
            Services Disponibles dans nos Dépôts
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-wood-100 space-y-2.5">
              <Forklift className="w-8 h-8 text-forest-700" />
              <h3 className="font-bold text-wood-950">Chargement Chariot Élévateur</h3>
              <p className="text-sm text-neutral-600">
                Nos caristes chargent directement vos palettes et grandes longueurs sur
                utilitaire, plateau ou remorque.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-wood-100 space-y-2.5">
              <PackageCheck className="w-8 h-8 text-wood-500" />
              <h3 className="font-bold text-wood-950">Retrait Comptoir Express</h3>
              <p className="text-sm text-neutral-600">
                Commandez sur le site et récupérez votre lot préparé et cerclé dès votre
                arrivée au comptoir.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-wood-100 space-y-2.5">
              <Truck className="w-8 h-8 text-forest-700" />
              <h3 className="font-bold text-wood-950">Accès Poids Lourds Facile</h3>
              <p className="text-sm text-neutral-600">
                Aires de manœuvre larges et balisées pour semi-remorques et camions de
                chantier.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4 : Livraison Chantier & Flotte Camion-Grue */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-wood-950">
              Livraison Directe sur Chantier en 24h à 48h
            </h2>
            <p className="text-sm text-neutral-700 leading-relaxed">
              Notre flotte de camions plateaux équipés de grues auxiliaires assure le
              déchargement précis de vos bois au plus près de votre zone de pose, sur toute
              la région Auvergne-Rhône-Alpes et départements limitrophes.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-forest-50 border border-forest-100">
                <p className="font-extrabold text-forest-800 text-lg">24h – 48h</p>
                <p className="text-xs text-neutral-600">Délai moyen sur produits en stock</p>
              </div>
              <div className="p-4 rounded-xl bg-wood-50 border border-wood-100">
                <p className="font-extrabold text-wood-800 text-lg">Grue 14 m</p>
                <p className="text-xs text-neutral-600">Déchargement précis sur chantier</p>
              </div>
            </div>
          </div>
          <div className="h-72 rounded-3xl overflow-hidden bg-wood-100">
            <img
              src="/images/hero-scierie.jpg"
              alt="Préparation de lots pour livraison chantier"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 5 : Procédure Click & Collect Pro */}
      <section className="py-14 bg-forest-50 border-t border-forest-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8 text-center">
            Comment fonctionne le Retrait Dépôt ?
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { step: "01", title: "Commandez en ligne", desc: "Sélectionnez vos bois dans le catalogue et validez votre demande." },
              { step: "02", title: "Préparation en dépôt", desc: "Notre équipe confirme votre commande dans le tableau de bord et prépare le lot." },
              { step: "03", title: "Retrait ou livraison", desc: "Passez charger au dépôt sans attente ou recevez votre livraison sur chantier." },
            ].map((s) => (
              <div key={s.step} className="p-6 rounded-2xl bg-white border border-forest-200">
                <span className="text-2xl font-extrabold text-forest-700">{s.step}</span>
                <h3 className="font-bold text-wood-950 mt-2">{s.title}</h3>
                <p className="text-sm text-neutral-600 mt-1">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6 : CTA Contact & Commande */}
      <section className="py-14 bg-forest-700 text-white text-center">
        <div className="max-w-3xl mx-auto px-4 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Prêt à passer commande ou visiter un dépôt ?
          </h2>
          <p className="text-sm text-forest-100">
            Consultez nos disponibilités en temps réel dans le catalogue en ligne.
          </p>
          <div className="pt-2">
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-wood-500 hover:bg-wood-300 text-wood-950 text-sm font-bold"
            >
              Voir tout le catalogue
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
