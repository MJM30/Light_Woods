import Link from "next/link";

export default function PublicFooter() {
  return (
    <footer className="bg-white border-t border-neutral-200 pt-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1 space-y-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo-light-woods.jpg"
              alt="Logo Light Woods"
              className="w-10 h-10 object-cover border border-wood-100"
            />
            <span className="font-extrabold text-wood-950">LIGHT WOODS</span>
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Négoce professionnel de bois de construction, charpente, coffrage et
            menuiserie en République Démocratique du Congo.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-wood-950 text-xs uppercase mb-3">Navigation</h4>
          <ul className="space-y-2 text-xs text-neutral-600">
            <li><Link href="/" className="hover:text-forest-700">Marketplace</Link></li>
            <li><Link href="/catalogue" className="hover:text-forest-700">Catalogue</Link></li>
            <li><Link href="/a-propos" className="hover:text-forest-700">À propos</Link></li>
            <li><Link href="/contact" className="hover:text-forest-700">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-wood-950 text-xs uppercase mb-3">Nos Essences RDC</h4>
          <ul className="space-y-2 text-xs text-neutral-600">
            <li>Kambala (Iroko)</li>
            <li>Sapelli & Sipo</li>
            <li>Wengé & Afrormosia</li>
            <li>Limba & Okoumé Marine</li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-wood-950 text-xs uppercase mb-3">Services Pro</h4>
          <ul className="space-y-2 text-xs text-neutral-600">
            <li>Commande en ligne</li>
            <li>Retrait comptoir Kinshasa</li>
            <li>Livraison camion-grue</li>
            <li>Découpe sur mesure</li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-wood-950 text-xs uppercase mb-3">Dépôts RDC</h4>
          <ul className="space-y-2 text-xs text-neutral-600">
            <li>Dépôt Limete — Av. des Poids Lourds, Kinshasa</li>
            <li>Parc Ngaliema — Route de Matadi, Kinshasa</li>
            <li>Tél : +243 81 000 18 40</li>
            <li>contact@lightwoods.cd</li>
          </ul>
        </div>
      </div>

      <div className="bg-wood-950 text-neutral-300 text-xs py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-2">
          <span>© 2026 Light Woods SARL (RDC) — Tous droits réservés.</span>
          <span className="text-wood-300">Bois de construction certifié • Kinshasa & Provinces</span>
        </div>
      </div>
    </footer>
  );
}
