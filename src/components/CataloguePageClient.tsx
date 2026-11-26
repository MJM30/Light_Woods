"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Ruler,
  ShieldCheck,
  Percent,
  Layers,
  Truck,
} from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { formatCurrency, UNIT_LABELS, CONDITION_LABELS } from "@/lib/format";

interface PublicProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  species: string;
  lengthCm: number | null;
  widthCm: number | null;
  thicknessMm: number | null;
  unit: string;
  salePrice: number;
  stockQuantity: number;
  condition: string;
  description: string | null;
  warehouse: { name: string };
}

const FALLBACK_CATALOG: PublicProduct[] = [
  {
    id: "demo-1",
    sku: "BOIS-MAD-KAM-400",
    name: "Madrier Kambala (Iroko) 75x225mm",
    category: "Charpente",
    species: "Kambala (Iroko)",
    lengthCm: 400,
    widthCm: 22.5,
    thicknessMm: 75,
    unit: "PIECE",
    salePrice: 48,
    stockQuantity: 185,
    condition: "TRAITE",
    description: "Madrier de charpente en Kambala congolais, haute durabilité anti-termites.",
    warehouse: { name: "Dépôt Principal Limete" },
  },
  {
    id: "demo-2",
    sku: "BOIS-CHV-SAP-400",
    name: "Chevron Sapelli 63x75mm",
    category: "Charpente",
    species: "Sapelli",
    lengthCm: 400,
    widthCm: 7.5,
    thicknessMm: 63,
    unit: "PIECE",
    salePrice: 18.5,
    stockQuantity: 320,
    condition: "SEC",
    description: "Chevron en Sapelli séché, parfait pour toitures et charpentes solides.",
    warehouse: { name: "Dépôt Principal Limete" },
  },
  {
    id: "demo-3",
    sku: "BOIS-PLN-LIM-400",
    name: "Planche de Coffrage Limba 27x200mm",
    category: "Coffrage",
    species: "Limba",
    lengthCm: 400,
    widthCm: 20,
    thicknessMm: 27,
    unit: "PIECE",
    salePrice: 13.5,
    stockQuantity: 120,
    condition: "BRUT",
    description: "Planche de coffrage brute en Limba pour chantiers béton et maçonnerie.",
    warehouse: { name: "Parc Bois Ngaliema" },
  },
  {
    id: "demo-4",
    sku: "BOIS-PTR-SIP-500",
    name: "Poutre Sipo Massif 200x200mm",
    category: "Charpente",
    species: "Sipo",
    lengthCm: 500,
    widthCm: 20,
    thicknessMm: 200,
    unit: "PIECE",
    salePrice: 215,
    stockQuantity: 14,
    condition: "SEC",
    description: "Poutre en Sipo massif séché à l'air, haute résistance mécanique.",
    warehouse: { name: "Dépôt Principal Limete" },
  },
  {
    id: "demo-5",
    sku: "BOIS-CTP-OKO-18",
    name: "Contreplaqué Marine Okoumé 18mm",
    category: "Panneaux",
    species: "Okoumé",
    lengthCm: 250,
    widthCm: 122,
    thicknessMm: 18,
    unit: "PIECE",
    salePrice: 68,
    stockQuantity: 95,
    condition: "TRAITE",
    description: "Panneau contreplaqué marine collage extérieur classe 3.",
    warehouse: { name: "Parc Bois Ngaliema" },
  },
  {
    id: "demo-6",
    sku: "BOIS-TER-WEN-240",
    name: "Lame de Terrasse Wengé 21x145mm",
    category: "Menuiserie & Extérieur",
    species: "Wengé",
    lengthCm: 240,
    widthCm: 14.5,
    thicknessMm: 21,
    unit: "M2",
    salePrice: 92,
    stockQuantity: 45,
    condition: "RABOTE",
    description: "Bois noble congolais classe 4 naturellement imputrescible.",
    warehouse: { name: "Parc Bois Ngaliema" },
  },
  {
    id: "demo-7",
    sku: "BOIS-BST-AFR-400",
    name: "Basting Afrormosia 63x175mm",
    category: "Charpente",
    species: "Afrormosia",
    lengthCm: 400,
    widthCm: 17.5,
    thicknessMm: 63,
    unit: "PIECE",
    salePrice: 36,
    stockQuantity: 140,
    condition: "TRAITE",
    description: "Basting en Afrormosia pour charpente lourde et plancher bois.",
    warehouse: { name: "Dépôt Principal Limete" },
  },
  {
    id: "demo-8",
    sku: "BOIS-VOL-TIA-300",
    name: "Volige Tiama 18x150mm",
    category: "Couverture",
    species: "Tiama",
    lengthCm: 300,
    widthCm: 15,
    thicknessMm: 18,
    unit: "M2",
    salePrice: 16,
    stockQuantity: 210,
    condition: "SEC",
    description: "Volige de couverture séchée pour toitures et plafonds bois.",
    warehouse: { name: "Dépôt Principal Limete" },
  },
];

function getProductImage(category: string, index: number): string {
  const cat = category.toLowerCase();
  if (cat.includes("charpente")) return "/images/hero-charpente.jpg";
  if (cat.includes("panneau") || cat.includes("menuiserie") || cat.includes("extérieur")) {
    return "/images/bois-panneaux.jpg";
  }
  if (cat.includes("coffrage") || cat.includes("couverture")) {
    return "/images/hero-scierie.jpg";
  }
  const list = [
    "/images/hero-charpente.jpg",
    "/images/hero-scierie.jpg",
    "/images/hero-chantier.jpg",
    "/images/bois-panneaux.jpg",
  ];
  return list[index % list.length];
}

export default function CataloguePageClient({
  initialProducts,
}: {
  initialProducts: PublicProduct[];
}) {
  const products = initialProducts.length > 0 ? initialProducts : FALLBACK_CATALOG;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [condition, setCondition] = useState("ALL");
  const [cart, setCart] = useState<{ product: PublicProduct; quantity: number }[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [purchasePurpose, setPurchasePurpose] = useState("Charpente & Construction");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderRef, setOrderRef] = useState<string | null>(null);

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const okCat = category === "ALL" || p.category === category;
      const okCond = condition === "ALL" || p.condition === condition;
      const q = search.trim().toLowerCase();
      const okSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.species.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return okCat && okCond && okSearch;
    });
  }, [products, category, condition, search]);

  const addToCart = (product: PublicProduct) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.product.id === product.id);
      if (ex) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.product.salePrice * i.quantity, 0);

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          email,
          purchasePurpose,
          notes,
          items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Erreur lors de l'envoi.");
      else {
        setOrderRef(data.reference);
        setCart([]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader
        cartCount={cartCount}
        onOpenCart={() => {
          setOrderRef(null);
          setModalOpen(true);
        }}
      />

      {/* Section 1 : Hero Catalogue — Image en arrière-plan plein cadre, bords droits */}
      <section
        className="relative bg-cover bg-center py-16 lg:py-24 text-white"
        style={{ backgroundImage: "url('/images/hero-charpente.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="inline-block px-3 py-1 bg-forest-700 text-white text-xs font-bold uppercase tracking-widest">
            Catalogue Complet Light Woods
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight max-w-3xl">
            Tous nos <span className="text-wood-300">Bois de Construction</span> en
            Stock Permanent
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 max-w-2xl">
            Charpente C24, coffrage, poutres chêne massif, contreplaqués marins et
            bois exotiques. Sélectionnez vos références et validez votre commande en
            ligne ou en retrait dépôt.
          </p>
        </div>
      </section>

      {/* Section 2 : Filtres & Grille Complète des Produits */}
      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="p-4 rounded-2xl bg-wood-50 border border-wood-100 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par nom, essence, référence SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-full border border-neutral-300 bg-white text-sm"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-4 py-2 rounded-full border border-neutral-300 bg-white text-sm"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "ALL" ? "Toutes catégories" : c}
                </option>
              ))}
            </select>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="px-4 py-2 rounded-full border border-neutral-300 bg-white text-sm"
            >
              <option value="ALL">Tous états du bois</option>
              {Object.entries(CONDITION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((product, idx) => (
              <div
                key={product.id}
                className="rounded-2xl border border-neutral-200 overflow-hidden flex flex-col justify-between bg-white"
              >
                <div>
                  <div className="relative h-52 bg-wood-50">
                    <img
                      src={getProductImage(product.category, idx)}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-forest-100 text-forest-950">
                      {product.category}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] font-mono text-neutral-500">{product.sku}</p>
                    <h3 className="font-bold text-wood-950 text-base mt-0.5 leading-snug">
                      {product.name}
                    </h3>
                    <p className="text-xs text-forest-800 font-semibold mt-1">
                      {product.species} • {CONDITION_LABELS[product.condition] || product.condition}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Dim. : {product.lengthCm ?? "—"} × {product.widthCm ?? "—"} cm /{" "}
                      {product.thicknessMm ?? "—"} mm
                    </p>
                  </div>
                </div>
                <div className="px-4 py-3.5 bg-wood-50 border-t border-wood-100 flex items-center justify-between">
                  <div>
                    <p className="text-base font-extrabold text-forest-800">
                      {formatCurrency(product.salePrice)}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      HT / {UNIT_LABELS[product.unit] || product.unit}
                    </p>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-forest-700 hover:bg-forest-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 : Tableau comparatif des sections & unités */}
      <section className="py-12 lg:py-16 bg-wood-50 border-y border-wood-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-6">
            Guide des Sections & Unités Disponibles
          </h2>
          <div className="bg-white rounded-2xl border border-wood-100 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-forest-950 text-white text-left text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Famille</th>
                  <th className="px-4 py-3">Essences courantes</th>
                  <th className="px-4 py-3">Sections standards</th>
                  <th className="px-4 py-3">Unité de vente</th>
                  <th className="px-4 py-3">Usage principal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                <tr>
                  <td className="px-4 py-3 font-bold">Charpente C24</td>
                  <td className="px-4 py-3">Sapin du Nord, Douglas, Pin</td>
                  <td className="px-4 py-3">63×75, 63×175, 75×225 mm</td>
                  <td className="px-4 py-3">Pièce / m³</td>
                  <td className="px-4 py-3">Solivage, toiture, ossature</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold">Poutres Massives</td>
                  <td className="px-4 py-3">Chêne de France, Douglas</td>
                  <td className="px-4 py-3">150×150, 200×200 mm</td>
                  <td className="px-4 py-3">Pièce / ml</td>
                  <td className="px-4 py-3">Poutres porteuses, rénovation</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold">Coffrage & Couverture</td>
                  <td className="px-4 py-3">Épicéa, Pin maritime</td>
                  <td className="px-4 py-3">18×150, 27×200 mm</td>
                  <td className="px-4 py-3">Pièce / m²</td>
                  <td className="px-4 py-3">Maçonnerie, voligeage</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold">Panneaux & Extérieur</td>
                  <td className="px-4 py-3">Okoumé Marine, Iroko</td>
                  <td className="px-4 py-3">18 mm (250×122 cm), 21×145 mm</td>
                  <td className="px-4 py-3">Pièce / m²</td>
                  <td className="px-4 py-3">Coffrage soigné, terrasses</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4 : Services de découpe & traitements */}
      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-wood-950 mb-8">
            Découpe sur Mesure & Traitements Certifiés
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border border-neutral-200 bg-white space-y-3">
              <Ruler className="w-8 h-8 text-forest-700" />
              <h3 className="font-bold text-lg text-wood-950">Mise à longueur en dépôt</h3>
              <p className="text-sm text-neutral-600">
                Découpe précise de vos madriers, poutres et panneaux selon vos plans de
                chantier avant chargement ou livraison.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-neutral-200 bg-white space-y-3">
              <ShieldCheck className="w-8 h-8 text-wood-500" />
              <h3 className="font-bold text-lg text-wood-950">Traitements Classe 2, 3 & 4</h3>
              <p className="text-sm text-neutral-600">
                Protection insecticide, fongicide et autoclave certifiée pour garantir la
                longévité de vos ouvrages intérieurs et extérieurs.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-neutral-200 bg-white space-y-3">
              <Layers className="w-8 h-8 text-forest-700" />
              <h3 className="font-bold text-lg text-wood-950">Rabotage 4 faces</h3>
              <p className="text-sm text-neutral-600">
                Finition lisse et chanfreinée disponible sur demande pour vos bois
                apparents, pergolas et aménagements intérieurs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5 : Tarifs Pro & Remises Volume */}
      <section className="py-12 lg:py-16 bg-forest-50 border-t border-forest-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-forest-800 font-bold text-sm">
              <Percent className="w-5 h-5" />
              Conditions Professionnelles
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-wood-950">
              Tarifs dégressifs pour Constructeurs, Artisans & Revendeurs
            </h2>
            <p className="text-sm text-neutral-700 leading-relaxed">
              Profitez de remises immédiates par palette ou par lot complet, ainsi que de
              facilités de paiement à 30 jours fin de mois pour les comptes professionnels
              ouverts chez Light Woods.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-forest-200">
              <p className="text-2xl font-extrabold text-forest-700">-5% à -12%</p>
              <p className="text-xs text-neutral-600 mt-1">Remise volume dès 10 m³ commandés</p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-forest-200">
              <p className="text-2xl font-extrabold text-wood-800">30 Jours</p>
              <p className="text-xs text-neutral-600 mt-1">Délai de règlement pour comptes pros</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6 : Bannière Devis Express */}
      <section className="bg-forest-700 text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <Truck className="w-10 h-10 mx-auto text-wood-300" />
          <h2 className="text-2xl sm:text-3xl font-bold">
            Besoin d&apos;un chiffrage complet pour votre chantier ?
          </h2>
          <p className="text-sm text-forest-100">
            Ajoutez vos bois au panier ou contactez directement l&apos;un de nos dépôts.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => setModalOpen(true)}
              className="px-6 py-2.5 rounded-full bg-wood-500 hover:bg-wood-300 text-wood-950 text-sm font-bold cursor-pointer"
            >
              Ouvrir mon panier ({cartCount})
            </button>
            <Link
              href="/depots"
              className="px-6 py-2.5 rounded-full bg-forest-900 hover:bg-forest-950 text-white text-sm font-semibold"
            >
              Voir nos dépôts
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />

      {/* Modal Panier */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-wood-950">Votre Panier / Devis</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-sm text-neutral-500 cursor-pointer"
              >
                Fermer
              </button>
            </div>
            {orderRef ? (
              <div className="text-center py-6 space-y-2">
                <CheckCircle2 className="w-12 h-12 text-forest-700 mx-auto" />
                <p className="font-bold text-lg">Commande enregistrée !</p>
                <p className="text-sm font-mono font-bold text-forest-800">{orderRef}</p>
              </div>
            ) : cart.length === 0 ? (
              <p className="text-sm text-neutral-500 py-6 text-center">
                Votre panier est vide. Ajoutez des produits du catalogue.
              </p>
            ) : (
              <form onSubmit={submitOrder} className="space-y-4">
                <div className="space-y-2">
                  {cart.map((i) => (
                    <div
                      key={i.product.id}
                      className="flex justify-between items-center p-2.5 rounded-xl bg-wood-50 text-sm"
                    >
                      <span className="font-medium truncate pr-2">{i.product.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(i.product.id, -1)}
                          className="p-1 bg-white border rounded cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-bold">{i.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(i.product.id, 1)}
                          className="p-1 bg-white border rounded cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateQty(i.product.id, -i.quantity)}
                          className="p-1 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <p className="text-right font-bold text-forest-900 text-sm">
                    Total TTC estimé : {formatCurrency(subtotal * 1.2)}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Nom ou entreprise *"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="px-3 py-2 rounded-lg border text-sm"
                  />
                  <input
                    required
                    placeholder="Téléphone *"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="px-3 py-2 rounded-lg border text-sm"
                  />
                  <input
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-3 py-2 rounded-lg border text-sm"
                  />
                  <input
                    required
                    placeholder="Projet / Motif d'achat *"
                    value={purchasePurpose}
                    onChange={(e) => setPurchasePurpose(e.target.value)}
                    className="px-3 py-2 rounded-lg border text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Notes chantier..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                />
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-forest-700 text-white font-semibold text-sm cursor-pointer"
                >
                  {submitting ? "Envoi..." : "Valider ma commande en ligne"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
