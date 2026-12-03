"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  BadgeCheck,
  MapPin,
  Store,
  MessageSquare,
  ShoppingBag,
  X,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Truck,
  Layers,
  Image as ImageIcon,
} from "lucide-react";
import PublicFooter from "@/components/PublicFooter";
import { formatCurrency, formatNumber, UNIT_LABELS, CONDITION_LABELS } from "@/lib/format";
import { DEMO_LISTINGS, DEMO_SHOPS } from "@/lib/marketplace-demo";

interface ListingItem {
  id: string;
  shopId: string;
  sku: string;
  title: string;
  category: string;
  species: string;
  lengthCm: number | null;
  widthCm: number | null;
  thicknessMm: number | null;
  unit: string;
  availableQty: number;
  price: number;
  condition: string;
  country: string;
  city: string;
  deliveryTerms: string | null;
  description: string | null;
  images: string[];
  shop: {
    id: string;
    slug: string;
    tradeName: string;
    city: string;
    country: string;
    status: string;
    phone: string;
  };
}

interface ShopItem {
  id: string;
  slug: string;
  tradeName: string;
  city: string;
  country: string;
  status: string;
  deliveryZones: string | null;
  _count: { listings: number; orders: number };
}

interface PaymentProvider {
  method: string;
  label: string;
  isCash: boolean;
  isConfigured: boolean;
  instructions: string;
}

const CATEGORIES = [
  { value: "", label: "Toutes catégories" },
  { value: "Charpente", label: "Charpente & Madriers" },
  { value: "Coffrage", label: "Coffrage & BTP" },
  { value: "Panneaux", label: "Panneaux & Contreplaqué" },
  { value: "Menuiserie & Extérieur", label: "Menuiserie & Terrasses" },
];

const DEFAULT_PROVIDERS: PaymentProvider[] = [
  {
    method: "MPESA",
    label: "M-Pesa (Vodacom)",
    isCash: false,
    isConfigured: false,
    instructions: "Paiement mobile M-Pesa. Confirmation requise par le prestataire.",
  },
  {
    method: "ORANGE_MONEY",
    label: "Orange Money",
    isCash: false,
    isConfigured: false,
    instructions: "Paiement mobile Orange Money. Confirmation requise par le prestataire.",
  },
  {
    method: "AIRTEL_MONEY",
    label: "Airtel Money",
    isCash: false,
    isConfigured: false,
    instructions: "Paiement mobile Airtel Money. Confirmation requise par le prestataire.",
  },
  {
    method: "WAVE",
    label: "Wave",
    isCash: false,
    isConfigured: false,
    instructions: "Paiement mobile Wave. Confirmation requise par le prestataire.",
  },
  {
    method: "ESPECES_VENDEUR",
    label: "Espèces (remise directe au vendeur)",
    isCash: true,
    isConfigured: true,
    instructions: "Espèces remises au vendeur au dépôt. Statut « À encaisser » jusqu'à confirmation.",
  },
  {
    method: "ESPECES_LIVREUR",
    label: "Espèces (remise au livreur à la livraison)",
    isCash: true,
    isConfigured: true,
    instructions: "Espèces remises au livreur à la réception. Statut « À encaisser » jusqu'à confirmation.",
  },
];

export default function MarketplacePage() {
  const [listings, setListings] = useState<ListingItem[]>(DEMO_LISTINGS);
  const [shops, setShops] = useState<ShopItem[]>(DEMO_SHOPS);
  const [commissionRate, setCommissionRate] = useState(10);
  const [providers, setProviders] = useState<PaymentProvider[]>(DEFAULT_PROVIDERS);
  const [loading, setLoading] = useState(false);

  // Filtres B2B façon Alibaba
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState("recent");

  // Modal commande
  const [orderListing, setOrderListing] = useState<ListingItem | null>(null);
  const [orderQty, setOrderQty] = useState(10);
  const [paymentMethod, setPaymentMethod] = useState("MPESA");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("Kinshasa");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<{
    reference: string;
    totalAmount: number;
    commissionAmount: number;
    sellerNetAmount: number;
    paymentStatus: string;
    paymentNote: string;
  } | null>(null);

  // Modal contacter vendeur
  const [contactListing, setContactListing] = useState<ListingItem | null>(null);
  const [inqForm, setInqForm] = useState({
    buyerName: "",
    buyerPhone: "",
    buyerEmail: "",
    message: "",
  });
  const [inqSent, setInqSent] = useState(false);

  const loadMarketplace = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (category) params.set("category", category);
      if (city) params.set("city", city);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (verifiedOnly) params.set("verifiedOnly", "true");
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/marketplace/listings?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || DEMO_LISTINGS);
        setShops(data.shops || DEMO_SHOPS);
        setCommissionRate(data.commissionRate ?? 10);
        if (data.paymentProviders?.length) setProviders(data.paymentProviders);
      }
    } catch {
      // Garde l'affichage instantané des offres de démonstration
    } finally {
      setLoading(false);
    }
  }, [search, category, city, minPrice, maxPrice, verifiedOnly, sort]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const selectedProvider = providers.find((p) => p.method === paymentMethod);
  const previewSubtotal = orderListing ? orderListing.price * orderQty : 0;
  const previewCommission = Math.round(previewSubtotal * (commissionRate / 100) * 100) / 100;
  const previewSellerNet = Math.round((previewSubtotal - previewCommission) * 100) / 100;

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderListing) return;
    setOrderLoading(true);
    setOrderError(null);
    try {
      const res = await fetch("/api/marketplace/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: orderListing.id,
          quantity: Number(orderQty),
          deliveryFee: 0,
          paymentMethod,
          deliveryAddress,
          deliveryCity,
          buyerPhone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || "Erreur lors de la commande.");
      } else {
        setOrderResult(data);
        loadMarketplace();
      }
    } finally {
      setOrderLoading(false);
    }
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactListing) return;
    await fetch("/api/marketplace/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId: contactListing.shopId,
        listingId: contactListing.id,
        ...inqForm,
      }),
    });
    setInqSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-neutral-900">
      {/* HEADER B2B FAÇON ALIBABA WHOLESALE */}
      <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img
              src="/images/logo-light-woods.jpg"
              alt="Logo Light Woods"
              className="w-10 h-10 object-cover border border-wood-100"
            />
            <div className="hidden sm:block">
              <span className="font-extrabold text-base text-wood-950 block leading-none">
                LIGHT WOODS
              </span>
              <span className="text-[10px] font-bold text-forest-700 uppercase">
                Wholesale B2B Bois
              </span>
            </div>
          </Link>

          {/* Grande barre de recherche centrale style Alibaba */}
          <div className="flex-1 max-w-2xl flex border-2 border-forest-700 bg-white">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher Kambala, Sapelli, madriers, contreplaqué, fournisseurs..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={loadMarketplace}
              className="px-5 bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold uppercase tracking-wide cursor-pointer shrink-0"
            >
              Rechercher
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-xs font-semibold">
            <Link href="/acheteur" className="text-neutral-700 hover:text-forest-700">
              Mes commandes
            </Link>
            <Link href="/vendeur" className="text-neutral-700 hover:text-forest-700">
              Espace Vendeur
            </Link>
            <Link
              href="/connexion"
              className="px-3.5 py-2 border border-neutral-300 hover:bg-neutral-50 text-neutral-900"
            >
              Connexion
            </Link>
            <Link
              href="/inscription"
              className="px-3.5 py-2 bg-wood-500 hover:bg-wood-300 text-wood-950 font-bold"
            >
              Devenir Vendeur
            </Link>
          </div>
        </div>

        {/* Barre secondaire de catégories façon Alibaba */}
        <div className="bg-white border-t border-neutral-100">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-10 flex items-center justify-between gap-4 overflow-x-auto text-xs">
            <div className="flex items-center gap-5 shrink-0">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  className={`font-semibold whitespace-nowrap py-1 transition cursor-pointer ${
                    category === cat.value
                      ? "text-forest-700 border-b-2 border-forest-700"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="hidden md:flex items-center gap-4 text-[11px] text-neutral-500 shrink-0">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-forest-700" /> Fournisseurs vérifiés
              </span>
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-wood-700" /> Livraison RDC 24h–48h
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] mx-auto px-4 sm:px-6 py-5 w-full space-y-6">
        {/* BLOC HAUT 3 COLONNES FAÇON ALIBABA WHOLESALE */}
        <section className="grid lg:grid-cols-12 gap-4">
          {/* Colonne gauche : Catégories rapides */}
          <div className="hidden lg:block lg:col-span-3 bg-white border border-neutral-200 p-4">
            <h2 className="text-xs font-bold uppercase text-wood-950 mb-3 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-forest-700" /> Catégories de Bois
            </h2>
            <ul className="space-y-2 text-xs">
              {CATEGORIES.filter((c) => c.value).map((c) => (
                <li key={c.value}>
                  <button
                    onClick={() => setCategory(c.value)}
                    className="w-full text-left py-1.5 px-2 hover:bg-forest-50 hover:text-forest-800 font-medium flex justify-between cursor-pointer"
                  >
                    <span>{c.label}</span>
                    <span className="text-neutral-400">›</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-3 border-t border-neutral-100">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-forest-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="accent-forest-700"
                />
                Vendeurs vérifiés uniquement
              </label>
            </div>
          </div>

          {/* Centre : Bannière Wholesale */}
          <div
            className="lg:col-span-6 relative bg-cover bg-center min-h-[240px] flex items-end p-6 text-white"
            style={{ backgroundImage: "url('/images/hero-charpente.jpg')" }}
          >
            <div className="absolute inset-0 bg-wood-950/65" />
            <div className="relative space-y-2 max-w-lg">
              <span className="inline-block px-2.5 py-0.5 bg-wood-500 text-wood-950 text-[10px] font-extrabold uppercase">
                Approvisionnement Direct Scieries RDC
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Achetez votre Bois de Construction en Gros au Meilleur Prix
              </h1>
              <p className="text-xs text-neutral-200">
                Paiement M-Pesa, Orange Money, Airtel Money, Wave ou espèces à la livraison.
                Commission transparente {commissionRate}%.
              </p>
            </div>
          </div>

          {/* Colonne droite : Carte Acheteur / Vendeur rapide */}
          <div className="lg:col-span-3 bg-white border border-neutral-200 p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-wood-950">Bienvenue sur Light Woods B2B</p>
              <p className="text-[11px] text-neutral-600">
                Accédez aux prix directs des scieries ou ouvrez votre boutique professionnelle.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/connexion"
                  className="py-2 text-center bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  className="py-2 text-center border border-wood-950 text-wood-950 hover:bg-wood-50 text-xs font-bold"
                >
                  S&apos;inscrire
                </Link>
              </div>
            </div>

            <div className="border-t border-neutral-100 pt-3 space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-neutral-500">
                Fournisseurs en vedette ({shops.length})
              </p>
              {shops.slice(0, 3).map((s) => (
                <Link
                  key={s.id}
                  href={`/boutiques/${s.slug}`}
                  className="flex items-center justify-between text-xs py-1 hover:text-forest-700"
                >
                  <span className="truncate font-medium flex items-center gap-1">
                    <Store className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                    {s.tradeName}
                  </span>
                  {s.status === "VERIFIE" && (
                    <BadgeCheck className="w-3.5 h-3.5 text-forest-700 shrink-0" />
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* BARRE DE FILTRES COMPACTE */}
        <section className="bg-white border border-neutral-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold text-wood-950">
              {listings.length} produit(s) disponibles
            </span>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ville (Kinshasa, Lubumbashi...)"
              className="px-2.5 py-1.5 border border-neutral-300 text-xs w-44"
            />
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Prix min ($)"
              className="px-2.5 py-1.5 border border-neutral-300 text-xs w-28"
            />
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Prix max ($)"
              className="px-2.5 py-1.5 border border-neutral-300 text-xs w-28"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-neutral-500">Trier par :</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-2.5 py-1.5 border border-neutral-300 bg-white text-xs font-semibold"
            >
              <option value="recent">Recommandés</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>
        </section>

        {/* GRILLE DENSE DE PRODUITS FAÇON ALIBABA WHOLESALE (4-5 COLONNES) */}
        {loading ? (
          <div className="py-16 text-center text-sm text-neutral-500">
            Chargement des offres grossistes...
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-white border border-neutral-200 p-12 text-center text-sm text-neutral-500">
            Aucun produit ne correspond à votre recherche.
          </div>
        ) : (
          <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {listings.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-neutral-200 hover:border-forest-700 transition flex flex-col justify-between group"
              >
                <div>
                  {/* Image produit carrée façon Alibaba */}
                  <div className="relative aspect-square bg-neutral-100 overflow-hidden">
                    <img
                      src={item.images[0] || "/images/hero-charpente.jpg"}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    {item.images.length > 1 && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/70 text-white text-[10px] inline-flex items-center gap-1">
                        <ImageIcon className="w-3 h-3" /> {item.images.length}
                      </span>
                    )}
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-wood-950/85 text-white text-[10px] font-semibold">
                      {item.species}
                    </span>
                  </div>

                  {/* Contenu dense façon Alibaba */}
                  <div className="p-3 space-y-1.5">
                    <h3 className="text-xs font-medium text-neutral-900 line-clamp-2 leading-snug min-h-[32px]">
                      {item.title}
                    </h3>

                    <div className="pt-0.5">
                      <span className="text-base font-extrabold text-neutral-950">
                        {formatCurrency(item.price)}
                      </span>
                      <span className="text-[11px] text-neutral-500 ml-1">
                        / {UNIT_LABELS[item.unit] || item.unit}
                      </span>
                    </div>

                    <p className="text-[11px] text-neutral-600">
                      Stock : <strong>{formatNumber(item.availableQty)}</strong> •{" "}
                      {CONDITION_LABELS[item.condition] || item.condition}
                    </p>

                    <div className="pt-1 border-t border-neutral-100 space-y-0.5">
                      <Link
                        href={`/boutiques/${item.shop.slug}`}
                        className="text-[11px] text-neutral-700 hover:text-forest-700 font-medium truncate block"
                      >
                        {item.shop.tradeName}
                      </Link>
                      <div className="flex items-center justify-between text-[10px]">
                        {item.shop.status === "VERIFIE" ? (
                          <span className="inline-flex items-center gap-0.5 text-forest-700 font-bold">
                            <BadgeCheck className="w-3 h-3" /> Vérifié
                          </span>
                        ) : (
                          <span className="text-neutral-400">Non vérifié</span>
                        )}
                        <span className="text-neutral-500 inline-flex items-center gap-0.5">
                          <MapPin className="w-2.5 h-2.5" /> {item.city}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Boutons d'action B2B compacts */}
                <div className="p-2.5 pt-0 grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => {
                      setOrderListing(item);
                      setOrderQty(Math.min(10, Math.max(1, item.availableQty)));
                      setOrderResult(null);
                      setOrderError(null);
                    }}
                    className="py-1.5 bg-forest-700 hover:bg-forest-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    Commander
                  </button>
                  <button
                    onClick={() => {
                      setContactListing(item);
                      setInqSent(false);
                    }}
                    className="py-1.5 border border-neutral-300 hover:bg-neutral-50 text-neutral-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Contacter
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>

      <PublicFooter />

      {/* Modal Commande avec transparence Commission Light Woods 10% */}
      {orderListing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-xl w-full p-6 border border-neutral-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-wood-950">Commander auprès du fournisseur</h3>
              <button onClick={() => setOrderListing(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            {orderResult ? (
              <div className="space-y-4 py-4 text-center">
                <CheckCircle2 className="w-12 h-12 text-forest-700 mx-auto" />
                <h4 className="text-lg font-bold text-wood-950">
                  Commande enregistrée : {orderResult.reference}
                </h4>
                <div className="p-4 bg-forest-50 border border-forest-200 text-xs text-left space-y-1">
                  <p><strong>Montant total :</strong> {formatCurrency(orderResult.totalAmount)}</p>
                  <p><strong>Commission Light Woods ({commissionRate}%) :</strong> {formatCurrency(orderResult.commissionAmount)}</p>
                  <p><strong>Montant net vendeur :</strong> {formatCurrency(orderResult.sellerNetAmount)}</p>
                  <p><strong>Statut paiement :</strong> {orderResult.paymentStatus}</p>
                  <p className="text-neutral-700 pt-1">{orderResult.paymentNote}</p>
                </div>
                <Link
                  href="/acheteur"
                  className="inline-block px-5 py-2.5 bg-forest-700 text-white text-xs font-bold uppercase"
                >
                  Suivre ma commande
                </Link>
              </div>
            ) : (
              <form onSubmit={handleOrder} className="space-y-4">
                <div className="p-3 bg-wood-50 border border-wood-100 text-xs">
                  <p className="font-bold text-wood-950">{orderListing.title}</p>
                  <p className="text-neutral-600">
                    Fournisseur : {orderListing.shop.tradeName} • {formatCurrency(orderListing.price)} /{" "}
                    {UNIT_LABELS[orderListing.unit]}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Quantité *</label>
                    <input
                      type="number"
                      min="1"
                      max={orderListing.availableQty}
                      required
                      value={orderQty}
                      onChange={(e) => setOrderQty(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-neutral-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Téléphone (+243) *</label>
                    <input
                      required
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Adresse de livraison *</label>
                    <input
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Ville *</label>
                    <input
                      required
                      value={deliveryCity}
                      onChange={(e) => setDeliveryCity(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Moyen de paiement *</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 text-sm bg-white"
                  >
                    {providers.map((p) => (
                      <option key={p.method} value={p.method}>
                        {p.label} {!p.isCash && !p.isConfigured ? "(En attente prestataire)" : ""}
                      </option>
                    ))}
                  </select>
                  {selectedProvider && (
                    <p className="text-[11px] text-neutral-600 mt-1 flex items-start gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-wood-700 shrink-0 mt-0.5" />
                      {selectedProvider.instructions}
                    </p>
                  )}
                </div>

                <div className="p-4 bg-forest-50 border border-forest-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Montant total acheteur</span>
                    <span className="font-bold text-sm text-wood-950">
                      {formatCurrency(previewSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-forest-800">
                    <span>Commission Light Woods ({commissionRate}%)</span>
                    <span className="font-semibold">{formatCurrency(previewCommission)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-700 border-t border-forest-200 pt-1">
                    <span>Montant net revenant au vendeur</span>
                    <span className="font-bold">{formatCurrency(previewSellerNet)}</span>
                  </div>
                </div>

                {orderError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs">
                    {orderError}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderListing(null)}
                    className="px-4 py-2 border border-neutral-300 text-xs font-semibold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={orderLoading}
                    className="px-6 py-2 bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold uppercase cursor-pointer"
                  >
                    {orderLoading ? "Validation..." : "Confirmer la commande"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal Contacter le vendeur */}
      {contactListing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 border border-neutral-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-wood-950">
                Contacter {contactListing.shop.tradeName}
              </h3>
              <button onClick={() => setContactListing(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            {inqSent ? (
              <p className="text-sm text-forest-800 py-4 text-center font-semibold">
                Votre message a été transmis au fournisseur !
              </p>
            ) : (
              <form onSubmit={handleSendInquiry} className="space-y-3">
                <input
                  required
                  placeholder="Votre nom *"
                  value={inqForm.buyerName}
                  onChange={(e) => setInqForm({ ...inqForm, buyerName: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 text-sm"
                />
                <input
                  required
                  placeholder="Téléphone (+243) *"
                  value={inqForm.buyerPhone}
                  onChange={(e) => setInqForm({ ...inqForm, buyerPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Votre question (disponibilité, livraison, tarif volume)..."
                  value={inqForm.message}
                  onChange={(e) => setInqForm({ ...inqForm, message: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-forest-700 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Envoyer au fournisseur
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
