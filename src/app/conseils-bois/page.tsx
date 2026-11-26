import Link from "next/link";
import { BookOpen, Shield, ThermometerSun, HelpCircle, CheckCircle2, ArrowRight } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

const ARTICLES = [
  {
    tag: "Charpente",
    title: "Sapin C24 vs Douglas : quelle essence choisir pour votre toiture ?",
    date: "14 Nov. 2026 • 4 min",
    excerpt:
      "Comparatif complet sur la résistance mécanique, la durabilité naturelle et le budget pour vos charpentes traditionnelles et fermettes.",
    image: "/images/hero-chantier.jpg",
  },
  {
    tag: "Panneaux",
    title: "Contreplaqué Marine Okoumé : tout savoir sur le collage classe 3",
    date: "08 Nov. 2026 • 3 min",
    excerpt:
      "Idéal pour les coffrages soignés, aménagements humides et menuiseries extérieures exigeantes.",
    image: "/images/bois-panneaux.jpg",
  },
  {
    tag: "Séchage",
    title: "Pourquoi le taux d'humidité du bois est crucial avant la pose",
    date: "01 Nov. 2026 • 3 min",
    excerpt:
      "Évitez les déformations et fissures en contrôlant l'hygrométrie de vos madriers et poutres dès la réception sur chantier.",
    image: "/images/hero-scierie.jpg",
  },
];

const ESSENCES = [
  { name: "Sapin du Nord C24", classe: "Classe 2 (traité)", usage: "Charpente, solivage, ossature", origin: "Scandinavie / Alpes" },
  { name: "Douglas Naturel", classe: "Classe 3 naturelle", usage: "Charpente apparente, bardage, pergola", origin: "Forêts françaises" },
  { name: "Chêne Massif", classe: "Classe 3 / 4", usage: "Poutres porteuses, rénovation patrimoine", origin: "Bourgogne / Centre" },
  { name: "Épicéa de Coffrage", classe: "Classe 1 / 2", usage: "Coffrage béton, étayage chantier", origin: "Massif alpin" },
  { name: "Iroko Exotique", classe: "Classe 4 naturelle", usage: "Terrasses, menuiserie extérieure durable", origin: "Afrique de l'Ouest" },
  { name: "Okoumé Marine", classe: "Classe 3 (collage)", usage: "Panneaux techniques, coffrage soigné", origin: "Filière certifiée" },
];

export default function ConseilsBoisPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      {/* Section 1 : Hero Conseils Bois — Image en arrière-plan plein cadre */}
      <section
        className="relative bg-cover bg-center py-16 lg:py-24 text-white"
        style={{ backgroundImage: "url('/images/hero-scierie.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-forest-700 text-white text-xs font-bold uppercase tracking-widest">
            Expertise & Guides Techniques
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            Conseils <span className="text-wood-300">Bois & Construction</span> par nos
            Spécialistes
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 max-w-2xl">
            Guides pratiques pour choisir vos essences, comprendre les classes d&apos;emploi
            et optimiser le stockage de vos matériaux sur chantier.
          </p>
        </div>
      </section>

      {/* Section 2 : Articles & Guides à la une */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-6">
            <BookOpen className="w-5 h-5 text-forest-700" />
            <h2 className="text-2xl font-bold text-wood-950">Dossiers Techniques Récents</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {ARTICLES.map((art) => (
              <article
                key={art.title}
                className="rounded-2xl border border-neutral-200 overflow-hidden bg-white flex flex-col"
              >
                <div className="h-52 bg-wood-100">
                  <img src={art.image} alt={art.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-xs font-bold text-wood-700 uppercase">{art.tag}</span>
                  <h3 className="font-bold text-wood-950 text-lg mt-1 leading-snug">{art.title}</h3>
                  <p className="text-xs text-neutral-500 mt-1">{art.date}</p>
                  <p className="text-sm text-neutral-600 mt-3 leading-relaxed">{art.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 : Guide Comparatif des Essences */}
      <section className="py-14 bg-wood-50 border-y border-wood-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-6">
            Guide Comparatif de nos Essences de Bois
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ESSENCES.map((e) => (
              <div key={e.name} className="p-5 rounded-2xl bg-white border border-wood-100 space-y-2">
                <h3 className="font-bold text-forest-800 text-base">{e.name}</h3>
                <p className="text-xs font-semibold text-wood-800 bg-wood-50 inline-block px-2.5 py-0.5 rounded-full">
                  {e.classe}
                </p>
                <p className="text-sm text-neutral-700 pt-1">
                  <strong>Usage :</strong> {e.usage}
                </p>
                <p className="text-xs text-neutral-500">
                  <strong>Provenance :</strong> {e.origin}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4 : Comprendre les Classes d'Emploi (1 à 4) */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-forest-700" />
            <h2 className="text-2xl font-bold text-wood-950">
              Comprendre les Classes d&apos;Emploi du Bois (NF EN 335)
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { c: "Classe 1", t: "Intérieur sec", d: "Bois toujours abrité, humidité < 20% (menuiserie intérieure, parquets)." },
              { c: "Classe 2", t: "Intérieur ou sous abri", d: "Charpentes, ossatures couvertes, humidification occasionnelle." },
              { c: "Classe 3", t: "Extérieur hors contact sol", d: "Bardages, pergolas, volets, menuiseries exposées à la pluie." },
              { c: "Classe 4", t: "Contact sol / eau douce", d: "Terrasses, poteaux plantés, traverses paysagères (Iroko, autoclave)." },
            ].map((item) => (
              <div key={item.c} className="p-5 rounded-2xl border border-neutral-200 bg-forest-50">
                <span className="inline-block px-2.5 py-1 rounded-full bg-forest-700 text-white text-xs font-bold">
                  {item.c}
                </span>
                <h3 className="font-bold text-wood-950 mt-3">{item.t}</h3>
                <p className="text-xs text-neutral-700 mt-1.5 leading-relaxed">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5 : Stockage et Séchage sur Chantier */}
      <section className="py-14 bg-forest-50 border-t border-forest-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-wood-800 font-bold text-sm">
              <ThermometerSun className="w-5 h-5" />
              Bonnes Pratiques Chantier
            </div>
            <h2 className="text-2xl font-bold text-wood-950">
              Comment stocker vos lots de bois avant la pose ?
            </h2>
            <ul className="space-y-2.5 text-sm text-neutral-700">
              {[
                "Surélevez toujours les piles de bois sur des chevrons calés à 20 cm du sol.",
                "Espacez les lits avec des baguettes (liteaux) pour assurer une ventilation homogène.",
                "Protégez le dessus par une bâche respirante sans enfermer hermétiquement les côtés.",
                "Stockez les contreplaqués marins parfaitement à plat pour éviter tout cintrage.",
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="h-72 rounded-3xl overflow-hidden bg-wood-100">
            <img
              src="/images/hero-charpente.jpg"
              alt="Stockage ventilé de bois de charpente"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 6 : FAQ Technique & CTA */}
      <section className="py-14 bg-wood-950 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <HelpCircle className="w-9 h-9 mx-auto text-wood-500" />
          <h2 className="text-2xl sm:text-3xl font-bold">
            Une question technique sur une section ou un calcul de portée ?
          </h2>
          <p className="text-sm text-neutral-300 max-w-xl mx-auto">
            Nos conseillers bois vous accompagnent au comptoir ou par téléphone pour
            dimensionner vos besoins avant commande.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/catalogue"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-forest-700 hover:bg-forest-600 text-white text-sm font-semibold"
            >
              Parcourir le catalogue
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/depots"
              className="px-6 py-2.5 rounded-full bg-wood-500 hover:bg-wood-300 text-wood-950 text-sm font-bold"
            >
              Contacter nos dépôts
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
