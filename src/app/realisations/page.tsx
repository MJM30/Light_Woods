import Link from "next/link";
import { Star, Award, CheckCircle2, ArrowRight } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

const PROJECTS = [
  {
    title: "Charpente traditionnelle — Résidence Les Cèdres (Lyon)",
    category: "Charpente C24 & Douglas",
    volume: "42 m³ livrés",
    image: "/images/hero-chantier.jpg",
    desc: "Fourniture complète de madriers Sapin C24 traités classe 2 et chevrons Douglas pour un programme de 14 logements.",
  },
  {
    title: "Aménagement & Terrasses Hôtel Panorama (Annecy)",
    category: "Iroko & Contreplaqué Marine",
    volume: "380 m² de lames",
    image: "/images/bois-panneaux.jpg",
    desc: "Lames de terrasse Iroko classe 4 rabotées et panneaux Okoumé 18 mm pour habillages extérieurs durables.",
  },
  {
    title: "Rénovation Ferme Historique (Chambéry)",
    category: "Poutres Chêne Massif",
    volume: "28 poutres 200×200",
    image: "/images/hero-scierie.jpg",
    desc: "Sélection de poutres en chêne de France séché à l'air libre avec mise à longueur en dépôt.",
  },
  {
    title: "Lotissement Ossature Bois (Grenoble)",
    category: "Charpente & Voliges",
    volume: "65 m³ fournis",
    image: "/images/hero-charpente.jpg",
    desc: "Approvisionnement cadencé en 4 livraisons camion-grue directement sur chantier.",
  },
];

export default function RealisationsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      {/* Section 1 : Hero Réalisations — Image en arrière-plan plein cadre */}
      <section
        className="relative bg-cover bg-center py-16 lg:py-24 text-white"
        style={{ backgroundImage: "url('/images/hero-chantier.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-forest-700 text-white text-xs font-bold uppercase tracking-widest">
            Nos Chantiers & Références
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            Les <span className="text-wood-300">Réalisations</span> de nos Clients
            Constructeurs & Artisans
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 max-w-2xl">
            Découvrez des exemples concrets de charpentes, extensions bois, terrasses et
            chantiers BTP approvisionnés par Light Woods.
          </p>
        </div>
      </section>

      {/* Section 2 : Chiffres Clés */}
      <section className="py-10 bg-forest-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <p className="text-3xl font-extrabold">+450</p>
            <p className="text-xs text-forest-100 mt-1">Chantiers livrés par an</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-wood-300">12 500 m³</p>
            <p className="text-xs text-forest-100 mt-1">De bois fournis depuis 2020</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold">98,6%</p>
            <p className="text-xs text-forest-100 mt-1">Livraisons respectant les délais</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-wood-300">4,9 / 5</p>
            <p className="text-xs text-forest-100 mt-1">Note moyenne clients pro</p>
          </div>
        </div>
      </section>

      {/* Section 3 : Galerie des Projets Phares */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">Projets Récents</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {PROJECTS.map((proj) => (
              <div
                key={proj.title}
                className="rounded-2xl border border-neutral-200 overflow-hidden bg-white"
              >
                <div className="h-64 bg-wood-100">
                  <img src={proj.image} alt={proj.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-6 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-forest-700 uppercase">{proj.category}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-wood-100 text-wood-900">
                      {proj.volume}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-wood-950">{proj.title}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{proj.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4 : Étude de Cas Détaillée */}
      <section className="py-14 bg-forest-50 border-y border-forest-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 h-80 rounded-3xl overflow-hidden bg-wood-100">
            <img
              src="/images/hero-chantier.jpg"
              alt="Étude de cas charpente Rhône-Alpes"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-forest-800 font-bold text-xs uppercase">
              <Award className="w-4 h-4" />
              Étude de Cas
            </div>
            <h2 className="text-2xl font-bold text-wood-950">
              Livraison cadencée pour un ensemble résidentiel en ossature bois
            </h2>
            <p className="text-sm text-neutral-700 leading-relaxed">
              Pour accompagner Bâtiments & Charpentes Duval SAS sur un chantier urbain à
              espace de stockage réduit, Light Woods a organisé 4 rotations camion-grue à
              date fixe directement depuis le Dépôt Principal Nord.
            </p>
            <ul className="space-y-2 text-sm text-neutral-800">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-forest-700" />
                Zéro rupture de stock sur 8 semaines de levage
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-forest-700" />
                Facturation unifiée entre commandes en ligne et compléments au comptoir
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 5 : Témoignages Clients */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">
            Ce que disent nos Partenaires
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Jean-Marc Duval",
                role: "Bâtiments & Charpentes Duval SAS",
                text: "Qualité constante sur le Sapin C24 et respect strict des créneaux de livraison sur chantier.",
              },
              {
                name: "Hélène Garnier",
                role: "Menuiserie Atelier Bois Clair",
                text: "Les contreplaqués marins Okoumé et les bois rabotés sont toujours impeccables et disponibles rapidement.",
              },
              {
                name: "Olivier Perret",
                role: "Négoce Matériaux Sud",
                text: "Une équipe réactive et un suivi clair de nos commandes et factures professionnelles.",
              },
            ].map((t) => (
              <div key={t.name} className="p-6 rounded-2xl border border-neutral-200 bg-wood-50 space-y-3">
                <div className="flex gap-1 text-wood-500">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-4 h-4 fill-wood-500" />
                  ))}
                </div>
                <p className="text-sm text-neutral-700 leading-relaxed">« {t.text} »</p>
                <div className="pt-2 border-t border-wood-100">
                  <p className="font-bold text-wood-950 text-sm">{t.name}</p>
                  <p className="text-xs text-neutral-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6 : CTA Projet */}
      <section className="py-14 bg-wood-950 text-white text-center">
        <div className="max-w-3xl mx-auto px-4 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Vous préparez un chantier de construction ou de rénovation ?
          </h2>
          <p className="text-sm text-neutral-300">
            Consultez notre catalogue complet et envoyez-nous votre liste de matériaux.
          </p>
          <div className="pt-2">
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-forest-700 hover:bg-forest-600 text-white text-sm font-semibold"
            >
              Accéder au catalogue
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
