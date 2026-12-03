"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import PublicFooter from "@/components/PublicFooter";
import { formatCurrency, UNIT_LABELS } from "@/lib/format";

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

interface CartItem {
  product: PublicProduct;
  quantity: number;
}

const DEMO_PRODUCTS: PublicProduct[] = [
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
    description: "Chevron en Sapelli séché, idéal pour toitures et charpentes solides.",
    warehouse: { name: "Dépôt Principal Limete" },
  },
  {
    id: "demo-3",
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
    id: "demo-4",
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
    id: "demo-5",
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
    description: "Poutre porteuse en Sipo massif séché à l'air libre.",
    warehouse: { name: "Dépôt Principal Limete" },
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
];

const FAQS = [
  {
    q: "Quel est le délai moyen de livraison sur chantier ?",
    a: "Les produits en stock sont livrés sous 24h à 48h ouvrées par camion-grue sur toute la région.",
  },
  {
    q: "Proposez-vous la découpe sur mesure en dépôt ?",
    a: "Oui, nos ateliers réalisent la mise à longueur de vos madriers, poutres et panneaux avant chargement.",
  },
  {
    q: "Quels modes de paiement acceptez-vous ?",
    a: "Nous acceptons les virements bancaires, cartes, espèces au comptoir, chèques et Mobile Money.",
  },
  {
    q: "Puis-je commander en ligne et retirer au dépôt ?",
    a: "Absolument. Votre commande en ligne est immédiatement transmise à notre équipe pour préparation et retrait express.",
  },
  {
    q: "Vos bois de charpente sont-ils traités et certifiés ?",
    a: "Oui, nos résineux C24 et bois traités répondent aux normes NF EN 335 (Classes 2, 3 et 4 selon l'usage).",
  },
  {
    q: "Comment suivre l'état de ma commande professionnelle ?",
    a: "Chaque commande reçoit une référence unique (WEB ou VNT) suivie en temps réel depuis notre espace de gestion.",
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
  const fallbacks = [
    "/images/hero-charpente.jpg",
    "/images/hero-scierie.jpg",
    "/images/hero-chantier.jpg",
    "/images/bois-panneaux.jpg",
  ];
  return fallbacks[index % fallbacks.length];
}

export default function StorefrontClient({
  initialProducts,
}: {
  initialProducts: PublicProduct[];
}) {
  const products = (initialProducts.length > 0 ? initialProducts : DEMO_PRODUCTS).slice(0, 6);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Formulaire commande en ligne
  const [customerName, setCustomerName] = useState("");
  const [customerType, setCustomerType] = useState("PARTICULIER");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [purchasePurpose, setPurchasePurpose] = useState("Construction");
  const [paymentMethod, setPaymentMethod] = useState("VIREMENT");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    reference: string;
    totalAmount: number;
  } | null>(null);

  const addToCart = (product: PublicProduct) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.max(0, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.salePrice * item.quantity,
    0
  );
  const tva = subtotal * 0.2;
  const totalTTC = subtotal + tva;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerType,
          phone,
          email,
          address,
          city,
          purchasePurpose,
          paymentMethod,
          notes,
          items: cart.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'envoi de la commande.");
      } else {
        setOrderSuccess({
          reference: data.reference,
          totalAmount: data.totalAmount,
        });
        setCart([]);
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      {/* SECTION 1 : Hero Plein Cadre avec Navbar intégrée (fidèle à la maquette) */}
      <section
        className="relative bg-cover bg-center min-h-[600px] lg:min-h-[680px] flex flex-col text-white"
        style={{ backgroundImage: "url('/images/hero-charpente.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/65" />

        {/* Barre de navigation transparente sur le hero */}
        <header className="relative z-20 border-b border-white/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/images/logo-light-woods.jpg"
                alt="Logo Light Woods"
                className="w-11 h-11 object-cover border border-white/30"
              />
              <span className="text-base font-extrabold tracking-wide text-white">
                LIGHT WOODS
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-neutral-100">
              <Link href="/" className="text-wood-300 font-semibold">
                Accueil
              </Link>
              <Link href="/marketplace" className="hover:text-wood-300 transition">
                Marketplace
              </Link>
              <Link href="/catalogue" className="hover:text-wood-300 transition">
                Catalogue
              </Link>
              <Link href="/a-propos" className="hover:text-wood-300 transition">
                À propos
              </Link>
              <Link href="/contact" className="hover:text-wood-300 transition">
                Contact
              </Link>
            </nav>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setOrderSuccess(null);
                  setShowOrderModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/40 hover:bg-white hover:text-wood-950 text-white text-xs font-semibold transition cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Panier</span>
                {cartCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-wood-500 text-wood-950">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-white cursor-pointer"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden bg-wood-950 border-t border-white/15 px-4 py-3 space-y-2 text-sm">
              <Link href="/" className="block py-1.5 text-white">Accueil</Link>
              <Link href="/catalogue" className="block py-1.5 text-white">Catalogue</Link>
              <Link href="/a-propos" className="block py-1.5 text-white">À propos</Link>
              <Link href="/contact" className="block py-1.5 text-white">Contact</Link>
            </div>
          )}
        </header>

        {/* Contenu centré du Hero */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-3xl text-center space-y-6">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-white">
              Transformez Vos Chantiers Avec un Bois qui Allie Solidité et Précision
            </h1>
            <p className="text-sm sm:text-base text-neutral-200 max-w-xl mx-auto leading-relaxed">
              Découvrez la sélection Light Woods : charpente C24, poutres chêne massif,
              panneaux marins et bois de coffrage disponibles en ligne et dans nos dépôts.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  setOrderSuccess(null);
                  setShowOrderModal(true);
                }}
                className="px-8 py-3.5 bg-white hover:bg-forest-50 text-wood-950 text-sm font-bold uppercase tracking-wide transition cursor-pointer"
              >
                Commander maintenant
              </button>
              <Link
                href="/catalogue"
                className="px-8 py-3.5 bg-forest-700 hover:bg-forest-600 text-white text-sm font-bold uppercase tracking-wide transition"
              >
                Voir le catalogue
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 : Catégories Phares (fidèle à "Featured Categories") */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-wood-950 mb-12">
            Catégories Phares
          </h2>
          <div className="grid md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-5 space-y-4">
              <h3 className="text-xl font-bold text-wood-950">
                Explorez selon votre type de chantier
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Chez Light Woods, nous savons que la qualité du bois détermine la pérennité
                de chaque ouvrage. Notre mission est de fournir aux constructeurs, artisans
                et particuliers des essences sélectionnées, séchées et traitées à prix direct
                dépôt.
              </p>
              <div className="pt-2">
                <Link
                  href="/catalogue"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-700 hover:text-forest-900"
                >
                  Explorer toutes les essences
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="md:col-span-7 h-72 sm:h-80 bg-wood-100 overflow-hidden">
              <img
                src="/images/hero-chantier.jpg"
                alt="Charpente en bois massif Light Woods"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 : Nos Nouveaux Arrivages (grille 3x2 fidèle à "Our New Collections") */}
      <section className="py-16 lg:py-20 bg-neutral-50 border-y border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-wood-950 mb-12">
            Nos Nouveaux Arrivages
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product, index) => (
              <div
                key={product.id}
                className="bg-white border border-neutral-200 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 bg-forest-100 text-forest-900 text-[11px] font-bold uppercase">
                      {product.stockQuantity > 0 ? "En stock" : "Sur commande"}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="w-3 h-3 bg-wood-900 inline-block" />
                      <span className="w-3 h-3 bg-wood-500 inline-block" />
                      <span className="w-3 h-3 bg-forest-700 inline-block" />
                    </div>
                  </div>

                  <div className="h-44 bg-wood-50 mb-4 overflow-hidden">
                    <img
                      src={getProductImage(product.category, index)}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2 pt-2 border-t border-neutral-100">
                  <div>
                    <h3 className="font-bold text-wood-950 text-sm leading-snug">
                      {product.name}
                    </h3>
                    <p className="text-base font-extrabold text-forest-800 mt-0.5">
                      {formatCurrency(product.salePrice)}
                      <span className="text-[11px] font-normal text-neutral-500 ml-1">
                        / {UNIT_LABELS[product.unit] || product.unit}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="px-3 py-1.5 border border-wood-950 hover:bg-wood-950 hover:text-white text-wood-950 text-xs font-semibold transition shrink-0 cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/catalogue"
              className="inline-block px-7 py-2.5 border border-wood-950 hover:bg-wood-950 hover:text-white text-wood-950 text-xs font-bold uppercase tracking-wide transition"
            >
              Voir tout le catalogue
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4 : Recommandés par Usage (Bento Grid fidèle à "Recommended With Style") */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-wood-950">
              Recommandés par Usage
            </h2>
            <p className="text-sm text-neutral-600 mt-2">
              Des gammes sélectionnées pour répondre avec rigueur à chaque étape de votre
              construction.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Grande carte verticale gauche */}
            <Link
              href="/catalogue"
              className="relative h-[420px] group overflow-hidden block bg-wood-950"
            >
              <img
                src="/images/hero-charpente.jpg"
                alt="Bois de Charpente & Ossature"
                className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-wood-950/35" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="text-lg font-bold">Charpente & Ossature</p>
                <span className="inline-flex items-center gap-1 mt-2 px-4 py-1.5 bg-white text-wood-950 text-xs font-bold">
                  Voir les produits <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            {/* Deux cartes empilées à droite */}
            <div className="grid gap-4">
              <Link
                href="/catalogue"
                className="relative h-[202px] group overflow-hidden block bg-wood-950"
              >
                <img
                  src="/images/hero-scierie.jpg"
                  alt="Coffrage & Gros Œuvre"
                  className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-wood-950/35" />
                <div className="absolute bottom-4 left-5 text-white">
                  <p className="text-base font-bold">Coffrage & Gros Œuvre</p>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-3.5 py-1 bg-white text-wood-950 text-xs font-bold">
                    Voir les produits <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>

              <Link
                href="/catalogue"
                className="relative h-[202px] group overflow-hidden block bg-wood-950"
              >
                <img
                  src="/images/bois-panneaux.jpg"
                  alt="Panneaux & Menuiserie"
                  className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-wood-950/35" />
                <div className="absolute bottom-4 left-5 text-white">
                  <p className="text-base font-bold">Panneaux Marins & Menuiserie</p>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-3.5 py-1 bg-white text-wood-950 text-xs font-bold">
                    Voir les produits <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            </div>

            {/* Grande bannière horizontale en bas */}
            <Link
              href="/a-propos#realisations"
              className="md:col-span-2 relative h-64 group overflow-hidden block bg-wood-950"
            >
              <img
                src="/images/hero-chantier.jpg"
                alt="Chantiers et Réalisations Pro"
                className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-wood-950/40" />
              <div className="absolute bottom-5 left-5 text-white">
                <p className="text-lg font-bold">Terrasses, Charpentes & Chantiers Pro</p>
                <span className="inline-flex items-center gap-1 mt-2 px-4 py-1.5 bg-white text-wood-950 text-xs font-bold">
                  Découvrir nos réalisations <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 5 : Ce qui nous distingue ? (3 colonnes fidèle à "What Sets us Apart?") */}
      <section className="py-16 lg:py-20 bg-forest-50 border-t border-forest-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-wood-950 mb-14">
            Ce qui nous distingue ?
          </h2>

          <div className="grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 space-y-10">
              <div>
                <h3 className="font-bold text-wood-950 text-base">
                  1. Qualité Structurelle
                </h3>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Bois classés C24, séchés au séchoir et sélectionnés auprès des meilleures
                  scieries pour une tenue mécanique irréprochable.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-wood-950 text-base">
                  2. Durabilité Certifiée
                </h3>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Traitements Classe 2, 3 et 4 conformes aux normes européennes et essences
                  naturellement durables comme le Douglas et l&apos;Iroko.
                </p>
              </div>
            </div>

            <div className="md:col-span-4 h-80 sm:h-96 bg-wood-100 overflow-hidden">
              <img
                src="/images/hero-scierie.jpg"
                alt="Savoir-faire bois Light Woods"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-4 space-y-10">
              <div>
                <h3 className="font-bold text-wood-950 text-base">
                  3. Stock Permanent
                </h3>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Plus de 1 200 m³ disponibles en permanence dans nos deux dépôts pour
                  répondre immédiatement à vos urgences chantier.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-wood-950 text-base">
                  4. Livraison Sans Effort
                </h3>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Livraison rapide en 24h-48h par camion-grue directement sur votre chantier
                  ou retrait express au comptoir.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 : FAQ Interactive (fidèle à "You've Got Questions & we've Got Answers") */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-wood-950">
              Vos Questions, Nos Réponses
            </h2>
            <p className="text-xs text-neutral-500">
              Vous avez encore une question sur nos essences ou nos délais ?
            </p>
            <div className="pt-1">
              <Link
                href="/contact"
                className="inline-block px-6 py-2 bg-wood-950 hover:bg-forest-800 text-white text-xs font-bold uppercase tracking-wide transition"
              >
                Nous contacter
              </Link>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="border border-neutral-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-wood-950 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-forest-700 transition ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-neutral-600 leading-relaxed border-t border-neutral-100 pt-2.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 8 : Bannière CTA Plein Cadre en Bas (fidèle à la maquette) */}
      <section
        className="relative bg-cover bg-center py-20 text-white text-center"
        style={{ backgroundImage: "url('/images/bois-panneaux.jpg')" }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-2xl mx-auto px-4 space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold leading-tight">
            Construisez Durable avec les Bois de Construction Light Woods
          </h2>
          <p className="text-xs sm:text-sm text-neutral-200">
            Commandez directement en ligne ou planifiez un retrait dans l&apos;un de nos
            dépôts professionnels.
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                setOrderSuccess(null);
                setShowOrderModal(true);
              }}
              className="px-8 py-3 bg-white hover:bg-forest-50 text-wood-950 text-xs font-bold uppercase tracking-wide transition cursor-pointer"
            >
              Commander maintenant
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 8 (DERNIÈRE SECTION) : Chiffres Clés & Performance */}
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

      {/* Modal Panier & Commande en ligne */}
      {showOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-neutral-200">
            <div className="p-5 border-b border-neutral-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-wood-950">
                Votre commande / demande de devis en ligne
              </h3>
              <button
                onClick={() => setShowOrderModal(false)}
                className="text-neutral-500 hover:text-neutral-800 text-sm font-medium cursor-pointer"
              >
                Fermer
              </button>
            </div>

            <div className="p-5">
              {orderSuccess ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-14 h-14 text-forest-700 mx-auto mb-3" />
                  <h4 className="text-xl font-bold text-wood-950">
                    Commande enregistrée !
                  </h4>
                  <p className="text-sm text-neutral-600 mt-2">
                    Référence :{" "}
                    <span className="font-mono font-bold text-forest-800">
                      {orderSuccess.reference}
                    </span>
                  </p>
                  <p className="text-sm text-neutral-600 mt-1">
                    Montant estimé TTC :{" "}
                    <span className="font-bold">
                      {formatCurrency(orderSuccess.totalAmount)}
                    </span>
                  </p>
                  <button
                    onClick={() => setShowOrderModal(false)}
                    className="mt-6 px-5 py-2.5 bg-forest-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-8 space-y-3">
                  <p className="text-neutral-500 text-sm">
                    Votre panier est vide. Ajoutez des produits depuis la collection ou le
                    catalogue complet.
                  </p>
                  <Link
                    href="/catalogue"
                    className="inline-block px-5 py-2 bg-forest-700 text-white text-xs font-bold uppercase"
                  >
                    Ouvrir le catalogue
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmitOrder} className="space-y-5">
                  <div className="space-y-2.5">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-center justify-between gap-3 p-3 bg-wood-50 border border-wood-100"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-neutral-900 truncate">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {formatCurrency(item.product.salePrice)} /{" "}
                            {UNIT_LABELS[item.product.unit] || item.product.unit}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, -1)}
                            className="p-1 bg-white border border-neutral-300 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, 1)}
                            className="p-1 bg-white border border-neutral-300 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(item.product.id, -item.quantity)
                            }
                            className="p-1 text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="p-3 bg-forest-50 border border-forest-100 text-sm space-y-1">
                      <div className="flex justify-between text-neutral-600">
                        <span>Sous-total HT</span>
                        <span>{formatCurrency(subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-neutral-600">
                        <span>TVA (20%)</span>
                        <span>{formatCurrency(tva)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-wood-950 text-base pt-1 border-t border-forest-200">
                        <span>Total estimé TTC</span>
                        <span>{formatCurrency(totalTTC)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <input
                      required
                      placeholder="Nom ou raison sociale *"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm"
                    />
                    <select
                      value={customerType}
                      onChange={(e) => setCustomerType(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm bg-white"
                    >
                      <option value="PARTICULIER">Particulier</option>
                      <option value="ENTREPRISE">Entreprise</option>
                      <option value="CONSTRUCTEUR">Constructeur</option>
                      <option value="REVENDEUR">Revendeur</option>
                    </select>
                    <input
                      required
                      placeholder="Téléphone *"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm"
                    />
                    <input
                      type="email"
                      placeholder="Courriel"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm"
                    />
                    <input
                      required
                      placeholder="Motif / Projet d'achat *"
                      value={purchasePurpose}
                      onChange={(e) => setPurchasePurpose(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm"
                    />
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm bg-white"
                    >
                      <option value="VIREMENT">Virement bancaire</option>
                      <option value="CARTE">Carte bancaire</option>
                      <option value="ESPECES">Espèces au dépôt</option>
                      <option value="CHEQUE">Chèque</option>
                      <option value="MOBILE_MONEY">Mobile Money</option>
                    </select>
                    <input
                      placeholder="Adresse de livraison"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm"
                    />
                    <input
                      placeholder="Ville"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="px-3 py-2 border border-neutral-300 text-sm"
                    />
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Notes / Instructions chantier"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 text-sm"
                  />

                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm">
                      {error}
                    </div>
                  )}

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowOrderModal(false)}
                      className="px-4 py-2 border border-neutral-300 text-sm font-medium cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2 bg-forest-700 hover:bg-forest-800 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? "Envoi..." : "Valider ma commande"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
