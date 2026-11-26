import Link from "next/link";
import { Shield, BookOpen, Star, CheckCircle2, ArrowRight } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

const PROJECTS = [
  {
    title: "Charpente & Toiture — Résidence La Gombe (Kinshasa)",
    category: "Kambala (Iroko) & Sapelli",
    volume: "42 m³ livrés",
    image: "/images/hero-chantier.jpg",
    desc: "Fourniture complète de madriers Kambala traités et chevrons Sapelli pour un immeuble résidentiel de standing à la Gombe.",
  },
  {
    title: "Terrasses & Menuiserie — Hôtel du Fleuve (Ngaliema)",
    category: "Wengé & Contreplaqué Marine",
    volume: "380 m² de lames",
    image: "/images/bois-panneaux.jpg",
    desc: "Lames de terrasse en bois dur congolais classe 4 rabotées et panneaux Okoumé 18 mm pour aménagements extérieurs durables.",
  },
  {
    title: "Poutres Porteuses — Centre Commercial Golf (Lubumbashi)",
    category: "Afrormosia & Sipo Massif",
    volume: "28 poutres 200×200",
    image: "/images/hero-scierie.jpg",
    desc: "Sélection de poutres massives séchées à l'air libre avec mise à longueur dans notre dépôt avant expédition au Haut-Katanga.",
  },
  {
    title: "Lotissement Villas — Ma Campagne (Kinshasa)",
    category: "Charpente Limba & Coffrage",
    volume: "65 m³ fournis",
    image: "/images/hero-charpente.jpg",
    desc: "Approvisionnement cadencé en 4 livraisons camion-grue directement sur chantier pour 12 villas modernes.",
  },
];

export default function AProposPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      {/* Section 1 : Hero À propos */}
      <section
        className="relative bg-cover bg-center py-16 lg:py-24 text-white"
        style={{ backgroundImage: "url('/images/hero-scierie.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-forest-700 text-white text-xs font-bold uppercase tracking-widest">
            À Propos de Light Woods RDC
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            L&apos;Expertise du <span className="text-wood-300">Bois Congolais</span>,
            nos Conseils & nos Réalisations
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 max-w-2xl">
            Basée à Kinshasa en République Démocratique du Congo, Light Woods SARL
            valorise les meilleures essences forestières congolaises pour vos chantiers
            de construction.
          </p>
        </div>
      </section>

      {/* Section 2 : Notre Entreprise & Mission */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-wood-950">
              Un partenaire fiable pour les bâtisseurs en RDC
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Light Woods SARL accompagne les entreprises de BTP, charpentiers, menuisiers,
              négociants et particuliers à Kinshasa, Lubumbashi, Matadi et Goma. Nous
              travaillons directement avec des scieries agréées de l&apos;Équateur, du
              Mai-Ndombe et du Kongo Central.
            </p>
            <ul className="space-y-2 text-sm text-neutral-800 pt-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-forest-700" />
                Essences nobles de RDC : Kambala (Iroko), Sapelli, Wengé, Limba, Sipo
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-forest-700" />
                Commandes en ligne et retraits au comptoir Limete & Ngaliema unifiés
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-forest-700" />
                Découpe sur mesure et livraison directe sur chantier
              </li>
            </ul>
          </div>
          <div className="md:col-span-6 h-80 bg-wood-100 overflow-hidden">
            <img
              src="/images/hero-charpente.jpg"
              alt="Dépôt et stock Light Woods Kinshasa"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 3 : Conseils Bois & Classes d'Emploi */}
      <section id="conseils-bois" className="py-16 bg-forest-50 border-y border-forest-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-forest-800 font-bold text-xs uppercase mb-2">
                <BookOpen className="w-4 h-4" />
                Conseils Bois
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-wood-950">
                Bien choisir son essence congolaise selon l&apos;usage
              </h2>
            </div>
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-700 hover:text-forest-900"
            >
              Voir les produits disponibles <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { c: "Classe 1", t: "Menuiserie intérieure", d: "Limba et Tiama séchés : parfaits pour portes, plafonds et agencements intérieurs." },
              { c: "Classe 2", t: "Charpente sous abri", d: "Sapelli et Sipo : excellente résistance mécanique pour solivages et charpentes." },
              { c: "Classe 3", t: "Extérieur exposé", d: "Afrormosia et Contreplaqué Marine Okoumé : haute tenue face aux pluies tropicales." },
              { c: "Classe 4", t: "Contact sol & eau", d: "Kambala (Iroko) et Wengé : bois naturellement imputrescibles et anti-termites." },
            ].map((item) => (
              <div key={item.c} className="p-5 bg-white border border-forest-200 space-y-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-forest-700 text-white text-xs font-bold">
                  <Shield className="w-3.5 h-3.5" />
                  {item.c}
                </span>
                <h3 className="font-bold text-wood-950 pt-1">{item.t}</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4 : Nos Réalisations & Chantiers */}
      <section id="realisations" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <span className="text-xs font-bold text-wood-700 uppercase">Réalisations en RDC</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-wood-950 mt-1">
              Chantiers Approvisionnés par Light Woods
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {PROJECTS.map((proj) => (
              <div key={proj.title} className="border border-neutral-200 bg-white">
                <div className="h-60 bg-wood-100 overflow-hidden">
                  <img src={proj.image} alt={proj.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-6 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-forest-700 uppercase">{proj.category}</span>
                    <span className="px-2.5 py-0.5 bg-wood-100 text-wood-900">{proj.volume}</span>
                  </div>
                  <h3 className="text-lg font-bold text-wood-950">{proj.title}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{proj.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5 : Témoignages Partenaires */}
      <section className="py-16 bg-wood-50 border-t border-wood-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">
            Ils nous font confiance en RDC
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Jean-Pierre Kasongo",
                role: "Congo Bâtiments & Charpentes SARL — Kinshasa",
                text: "Qualité constante sur le Kambala et le Sapelli, avec des livraisons ponctuelles sur nos chantiers de la Gombe.",
              },
              {
                name: "Chantal Tshisekedi",
                role: "Menuiserie Ébène du Fleuve — Ngaliema",
                text: "Leur Wengé et leurs contreplaqués marins Okoumé sont toujours bien séchés et prêts pour nos ateliers.",
              },
              {
                name: "Patient Ilunga",
                role: "Négoce Matériaux Katanga — Lubumbashi",
                text: "Une équipe professionnelle et un suivi transparent de nos commandes et factures en dollars.",
              },
            ].map((t) => (
              <div key={t.name} className="p-6 bg-white border border-wood-100 space-y-3">
                <div className="flex gap-1 text-wood-500">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-4 h-4 fill-wood-500" />
                  ))}
                </div>
                <p className="text-sm text-neutral-700 leading-relaxed">« {t.text} »</p>
                <div className="pt-2 border-t border-neutral-100">
                  <p className="font-bold text-wood-950 text-sm">{t.name}</p>
                  <p className="text-xs text-neutral-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6 (DERNIÈRE SECTION) : Chiffres Clés */}
      <section className="py-12 bg-forest-700 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <p className="text-3xl font-extrabold">+1 200 m³</p>
            <p className="text-xs text-forest-100 mt-1 uppercase tracking-wide">Stock permanent</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-wood-300">24h–48h</p>
            <p className="text-xs text-forest-100 mt-1 uppercase tracking-wide">Livraison chantier</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold">2 Dépôts</p>
            <p className="text-xs text-forest-100 mt-1 uppercase tracking-wide">Retrait comptoir</p>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-wood-300">98,6%</p>
            <p className="text-xs text-forest-100 mt-1 uppercase tracking-wide">Clients satisfaits</p>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
