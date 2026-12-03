"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingBag,
  MessageSquare,
  Plus,
  Upload,
  LogOut,
  BadgeCheck,
  X,
  Search,
  Bell,
  ExternalLink,
  Phone,
  MapPin,
  Calendar,
  Eye,
  Menu,
  Info,
} from "lucide-react";
import { formatCurrency, formatDate, formatNumber, UNIT_LABELS } from "@/lib/format";

interface SellerOrder {
  id: string;
  reference: string;
  totalAmount: number;
  commissionRate: number;
  commissionAmount: number;
  sellerNetAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  deliveryAddress: string;
  deliveryCity: string;
  buyerPhone: string;
  notes: string | null;
  createdAt: string;
  buyer: { name: string; email?: string };
  items: {
    id: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    listing: { title: string; unit: string };
  }[];
}

interface SellerData {
  shop: {
    id: string;
    tradeName: string;
    legalName: string;
    description: string | null;
    phone: string;
    email: string;
    address: string;
    city: string;
    country: string;
    deliveryZones: string | null;
    contactPerson: string;
    verificationInfo: string | null;
    status: string;
  } | null;
  listings: {
    id: string;
    sku: string;
    title: string;
    category: string;
    species: string;
    unit: string;
    availableQty: number;
    price: number;
    status: string;
    images: string[];
  }[];
  orders: SellerOrder[];
  inquiries: {
    id: string;
    buyerName: string;
    buyerPhone: string;
    message: string;
    sellerReply: string | null;
    status: string;
    createdAt: string;
    listing: { title: string } | null;
  }[];
  kpis: {
    grossSales: number;
    totalCommissions: number;
    netToReceive: number;
    ordersCount: number;
    activeListingsCount: number;
  } | null;
}

type SellerTab = "commandes" | "annonces" | "messages" | "boutique";

export default function VendeurPage() {
  const router = useRouter();
  const [data, setData] = useState<SellerData | null>(null);
  const [tab, setTab] = useState<SellerTab>("commandes");
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<SellerOrder | null>(null);

  const [newListingOpen, setNewListingOpen] = useState(false);
  const [listingForm, setListingForm] = useState({
    title: "",
    sku: "",
    category: "Charpente",
    species: "Kambala (Iroko)",
    unit: "PIECE",
    availableQty: "50",
    price: "45",
    condition: "SEC",
    country: "RDC",
    city: "Kinshasa",
    deliveryTerms: "",
    description: "",
    images: [] as string[],
  });
  const [uploading, setUploading] = useState(false);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/seller");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        setListingForm((prev) => ({ ...prev, images: [...prev.images, json.url] }));
      } else {
        alert(json.error || "Erreur upload image");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/seller", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...listingForm,
        availableQty: Number(listingForm.availableQty),
        price: Number(listingForm.price),
      }),
    });
    if (res.ok) {
      setNewListingOpen(false);
      load();
    } else {
      const d = await res.json();
      alert(d.error || "Erreur création annonce");
    }
  };

  const toggleListingStatus = async (listingId: string, status: string) => {
    await fetch("/api/seller", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_LISTING_STATUS", listingId, status }),
    });
    load();
  };

  const handleOrderAction = async (
    orderId: string,
    payload: { orderStatus?: string; confirmCashPayment?: boolean }
  ) => {
    await fetch("/api/seller", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_ORDER", orderId, ...payload }),
    });
    load();
  };

  const handleReply = async (inquiryId: string) => {
    const reply = replyText[inquiryId];
    if (!reply) return;
    await fetch("/api/seller", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REPLY_INQUIRY", inquiryId, reply }),
    });
    load();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/connexion");
  };

  const TAB_TITLES: Record<SellerTab, string> = {
    commandes: "Commandes & Livraisons Clients",
    annonces: "Mes Annonces Bois",
    messages: "Demandes des Acheteurs",
    boutique: "Profil de ma Boutique",
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#FAFAFB] border-r border-neutral-200 text-neutral-800">
      <div className="h-14 px-4 flex items-center justify-between border-b border-neutral-200 bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/logo-light-woods.jpg"
            alt="Logo Light Woods"
            className="w-8 h-8 object-cover border border-neutral-200 shrink-0"
          />
          <div className="min-w-0">
            <span className="font-bold text-xs text-neutral-950 block truncate leading-none">
              {data?.shop?.tradeName || "Espace Vendeur"}
            </span>
            <span className="text-[10px] text-forest-700 font-semibold">
              Boutique Vendeur RDC
            </span>
          </div>
        </div>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden text-neutral-500 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="w-full pl-8 pr-10 py-1.5 bg-white border border-neutral-200 text-xs focus:outline-none focus:border-forest-700"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400 font-mono">
            ⌘K
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
        <div>
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Menu principal
          </p>
          <div className="space-y-0.5">
            {[
              { id: "commandes", label: "Commandes & Livraisons", icon: ShoppingBag },
              { id: "annonces", label: "Mes Annonces Bois", icon: Package },
              { id: "messages", label: "Demandes Acheteurs", icon: MessageSquare },
              { id: "boutique", label: "Profil Boutique", icon: Store },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id as SellerTab);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition border cursor-pointer ${
                    active
                      ? "bg-white border-neutral-200 border-l-2 border-l-forest-700 text-neutral-950 font-semibold"
                      : "border-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-forest-700" : "text-neutral-500"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Plateforme
          </p>
          <Link
            href="/marketplace"
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 transition"
          >
            <ExternalLink className="w-4 h-4 text-neutral-500" />
            <span>Voir la Marketplace</span>
          </Link>
        </div>
      </nav>

      <div className="p-3 border-t border-neutral-200 bg-white">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 bg-[#FAFAFB] border border-neutral-200">
          <div className="min-w-0">
            <p className="text-xs font-bold text-neutral-950 truncate">
              {data?.shop?.contactPerson || "Vendeur"}
            </p>
            <p className="text-[10px] text-forest-700 font-semibold">
              {data?.shop?.status || "VENDEUR"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            title="Déconnexion"
            className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-white text-neutral-900">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-60 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Barre supérieure identique au dashboard admin */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 border border-neutral-200 text-neutral-700 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h2 className="text-base font-bold text-neutral-950">{TAB_TITLES[tab]}</h2>
            {data?.shop && (
              <span
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold ${
                  data.shop.status === "VERIFIE"
                    ? "bg-forest-100 text-forest-900"
                    : "bg-wood-100 text-wood-900"
                }`}
              >
                {data.shop.status === "VERIFIE" && <BadgeCheck className="w-3 h-3" />}
                {data.shop.status}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button className="p-2 border border-neutral-200 text-neutral-600 hover:bg-neutral-50 cursor-pointer">
              <Bell className="w-4 h-4" />
            </button>
            <button
              onClick={() => setNewListingOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-950 hover:bg-forest-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nouvelle annonce
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto space-y-5">
          {loading ? (
            <p className="text-sm text-neutral-500">Chargement de votre espace vendeur...</p>
          ) : !data?.shop ? (
            <div className="p-8 border border-neutral-200 text-center text-sm text-neutral-600">
              Aucune boutique associée à ce compte.
            </div>
          ) : (
            <>
              {/* Bandeau KPI 4 colonnes unifié (identique au dashboard admin) */}
              {data.kpis && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
                  <div className="p-4 space-y-1">
                    <div className="flex items-center gap-1 text-xs text-neutral-500">
                      <span>Ventes brutes</span>
                      <Info className="w-3.5 h-3.5 text-neutral-400" />
                    </div>
                    <p className="text-2xl font-bold text-neutral-950">
                      {formatCurrency(data.kpis.grossSales)}
                    </p>
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="flex items-center gap-1 text-xs text-neutral-500">
                      <span>Commission Light Woods (10%)</span>
                      <Info className="w-3.5 h-3.5 text-neutral-400" />
                    </div>
                    <p className="text-2xl font-bold text-wood-800">
                      -{formatCurrency(data.kpis.totalCommissions)}
                    </p>
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="flex items-center gap-1 text-xs text-neutral-500">
                      <span>Net à recevoir</span>
                      <Info className="w-3.5 h-3.5 text-neutral-400" />
                    </div>
                    <p className="text-2xl font-bold text-forest-700">
                      {formatCurrency(data.kpis.netToReceive)}
                    </p>
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="flex items-center gap-1 text-xs text-neutral-500">
                      <span>Commandes / Annonces</span>
                      <Info className="w-3.5 h-3.5 text-neutral-400" />
                    </div>
                    <p className="text-2xl font-bold text-neutral-950">
                      {data.kpis.ordersCount} / {data.kpis.activeListingsCount}
                    </p>
                  </div>
                </div>
              )}

              {/* ONGLET COMMANDES AVEC TOUTES LES INFOS CLIENT & LIVRAISON */}
              {tab === "commandes" && (
                <div className="border border-neutral-200 bg-white overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAFAFB] border-b border-neutral-200 text-left text-neutral-500 font-semibold">
                      <tr>
                        <th className="px-4 py-3">Réf. & Date</th>
                        <th className="px-4 py-3">Client & Téléphone</th>
                        <th className="px-4 py-3">Adresse de livraison</th>
                        <th className="px-4 py-3">Produits à livrer</th>
                        <th className="px-4 py-3 text-right">Net Vendeur</th>
                        <th className="px-4 py-3">Paiement / Statut</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {data.orders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-neutral-500">
                            Aucune commande client reçue pour le moment.
                          </td>
                        </tr>
                      ) : (
                        data.orders.map((o) => (
                          <tr key={o.id} className="hover:bg-[#FAFAFB]">
                            <td className="px-4 py-3">
                              <span className="font-mono font-bold text-neutral-950 block">
                                {o.reference}
                              </span>
                              <span className="text-[11px] text-neutral-500 inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> {formatDate(o.createdAt)}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-neutral-950">{o.buyer.name}</p>
                              <p className="text-forest-800 font-medium inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {o.buyerPhone}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-neutral-700">
                              <p className="inline-flex items-start gap-1">
                                <MapPin className="w-3.5 h-3.5 text-wood-700 shrink-0 mt-0.5" />
                                <span>
                                  {o.deliveryAddress}, <strong>{o.deliveryCity}</strong>
                                </span>
                              </p>
                            </td>
                            <td className="px-4 py-3 text-neutral-800">
                              {o.items?.map((i) => (
                                <p key={i.id} className="truncate max-w-[220px]">
                                  <strong>{i.quantity}</strong> {UNIT_LABELS[i.listing.unit] || i.listing.unit} — {i.listing.title}
                                </p>
                              ))}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <p className="font-bold text-forest-700">{formatCurrency(o.sellerNetAmount)}</p>
                              <p className="text-[10px] text-neutral-500">
                                Total : {formatCurrency(o.totalAmount)} (-{o.commissionRate}%)
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 bg-wood-100 text-wood-900 font-bold block w-fit mb-1">
                                {o.paymentStatus}
                              </span>
                              <span className="px-2 py-0.5 bg-forest-100 text-forest-900 font-bold block w-fit">
                                {o.orderStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                onClick={() => setSelectedOrder(o)}
                                className="inline-flex items-center gap-1 text-neutral-800 font-semibold hover:underline cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> Détails
                              </button>
                              {o.paymentStatus === "A_ENCAISSER" && (
                                <button
                                  onClick={() => handleOrderAction(o.id, { confirmCashPayment: true })}
                                  className="text-forest-700 font-bold hover:underline cursor-pointer"
                                >
                                  Encaisser
                                </button>
                              )}
                              {o.orderStatus !== "LIVREE" && o.orderStatus !== "ANNULEE" && (
                                <button
                                  onClick={() => handleOrderAction(o.id, { orderStatus: "LIVREE" })}
                                  className="text-forest-800 font-semibold hover:underline cursor-pointer"
                                >
                                  Livrée
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ONGLET ANNONCES */}
              {tab === "annonces" && (
                <div className="border border-neutral-200 bg-white overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAFAFB] border-b text-left text-neutral-500 font-semibold">
                      <tr>
                        <th className="px-4 py-3">Produit bois</th>
                        <th className="px-4 py-3">Essence</th>
                        <th className="px-4 py-3 text-right">Prix HT</th>
                        <th className="px-4 py-3 text-right">Stock</th>
                        <th className="px-4 py-3">Statut</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {data.listings.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                            Vous n&apos;avez pas encore publié d&apos;annonce. Cliquez sur « + Nouvelle annonce ».
                          </td>
                        </tr>
                      ) : (
                        data.listings.map((l) => (
                          <tr key={l.id} className="hover:bg-[#FAFAFB]">
                            <td className="px-4 py-3 font-semibold text-neutral-950">{l.title}</td>
                            <td className="px-4 py-3">{l.species}</td>
                            <td className="px-4 py-3 text-right font-bold">{formatCurrency(l.price)}</td>
                            <td className="px-4 py-3 text-right">
                              {formatNumber(l.availableQty)} {UNIT_LABELS[l.unit]}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 bg-forest-100 text-forest-900 font-bold">
                                {l.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2">
                              <button
                                onClick={() =>
                                  toggleListingStatus(l.id, l.status === "ACTIF" ? "EN_PAUSE" : "ACTIF")
                                }
                                className="text-forest-700 font-semibold hover:underline cursor-pointer"
                              >
                                {l.status === "ACTIF" ? "Mettre en pause" : "Activer"}
                              </button>
                              <button
                                onClick={() => toggleListingStatus(l.id, "RETIRE")}
                                className="text-red-600 font-semibold hover:underline cursor-pointer"
                              >
                                Retirer
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ONGLET MESSAGES */}
              {tab === "messages" && (
                <div className="space-y-3">
                  {data.inquiries.length === 0 ? (
                    <div className="p-8 border border-neutral-200 text-center text-xs text-neutral-500">
                      Aucune demande d&apos;acheteur pour le moment.
                    </div>
                  ) : (
                    data.inquiries.map((inq) => (
                      <div key={inq.id} className="bg-white border border-neutral-200 p-4 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="font-bold text-wood-950">
                            {inq.buyerName} ({inq.buyerPhone})
                          </span>
                          <span className="text-neutral-500">{formatDate(inq.createdAt)}</span>
                        </div>
                        <p className="text-neutral-700">{inq.message}</p>
                        {inq.sellerReply ? (
                          <p className="p-2.5 bg-forest-50 border border-forest-200 text-forest-900">
                            <strong>Votre réponse :</strong> {inq.sellerReply}
                          </p>
                        ) : (
                          <div className="flex gap-2 pt-1">
                            <input
                              placeholder="Votre réponse à l'acheteur..."
                              value={replyText[inq.id] || ""}
                              onChange={(e) => setReplyText({ ...replyText, [inq.id]: e.target.value })}
                              className="flex-1 px-3 py-1.5 border border-neutral-300 text-xs"
                            />
                            <button
                              onClick={() => handleReply(inq.id)}
                              className="px-4 py-1.5 bg-forest-700 text-white font-bold cursor-pointer"
                            >
                              Répondre
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ONGLET PROFIL BOUTIQUE */}
              {tab === "boutique" && (
                <div className="bg-white border border-neutral-200 p-6 max-w-2xl space-y-2 text-sm">
                  <p><strong>Nom commercial :</strong> {data.shop.tradeName}</p>
                  <p><strong>Raison sociale :</strong> {data.shop.legalName}</p>
                  <p><strong>Téléphone :</strong> {data.shop.phone}</p>
                  <p><strong>E-mail :</strong> {data.shop.email}</p>
                  <p><strong>Adresse :</strong> {data.shop.address}, {data.shop.city} ({data.shop.country})</p>
                  <p><strong>Zones de livraison :</strong> {data.shop.deliveryZones || "—"}</p>
                  <p><strong>Vérification :</strong> {data.shop.verificationInfo || "En attente"}</p>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal Détails Complets d'une Commande (Bon de livraison vendeur) */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-xl w-full p-6 border border-neutral-200 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-wood-950">
                  Détails Commande {selectedOrder.reference}
                </h3>
                <p className="text-xs text-neutral-500">
                  Date de commande : {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-[#FAFAFB] p-4 border border-neutral-200">
              <div>
                <p className="text-neutral-500 uppercase font-bold text-[10px]">Client</p>
                <p className="font-bold text-neutral-950">{selectedOrder.buyer.name}</p>
                <p className="text-forest-800 font-semibold">{selectedOrder.buyerPhone}</p>
                {selectedOrder.buyer.email && (
                  <p className="text-neutral-500">{selectedOrder.buyer.email}</p>
                )}
              </div>
              <div>
                <p className="text-neutral-500 uppercase font-bold text-[10px]">Livraison</p>
                <p className="font-semibold text-neutral-950">{selectedOrder.deliveryAddress}</p>
                <p className="text-neutral-700">{selectedOrder.deliveryCity}, RDC</p>
                <p className="text-neutral-500">Paiement : {selectedOrder.paymentMethod}</p>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="font-bold uppercase text-neutral-500 text-[10px]">Produits à livrer</p>
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between p-2.5 border border-neutral-200">
                  <span className="font-semibold">{item.listing.title}</span>
                  <span>
                    <strong>{item.quantity}</strong> {UNIT_LABELS[item.listing.unit] || item.listing.unit} ×{" "}
                    {formatCurrency(item.unitPrice)}
                  </span>
                </div>
              ))}
            </div>

            {selectedOrder.notes && (
              <p className="text-xs p-3 bg-wood-50 border border-wood-100 text-wood-900">
                <strong>Note client :</strong> {selectedOrder.notes}
              </p>
            )}

            <div className="p-3 bg-forest-50 border border-forest-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span>Total commande</span>
                <span className="font-bold">{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-wood-800">
                <span>Commission Light Woods ({selectedOrder.commissionRate}%)</span>
                <span>-{formatCurrency(selectedOrder.commissionAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-forest-800 border-t border-forest-200 pt-1">
                <span>Net vendeur à recevoir</span>
                <span>{formatCurrency(selectedOrder.sellerNetAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal nouvelle annonce */}
      {newListingOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-xl w-full p-6 border border-neutral-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-wood-950">Publier une nouvelle annonce bois</h3>
              <button onClick={() => setNewListingOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreateListing} className="space-y-3 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Titre de l'annonce *"
                  value={listingForm.title}
                  onChange={(e) => setListingForm({ ...listingForm, title: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  required
                  placeholder="Référence SKU *"
                  value={listingForm.sku}
                  onChange={(e) => setListingForm({ ...listingForm, sku: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  required
                  placeholder="Catégorie (Charpente, Coffrage...)"
                  value={listingForm.category}
                  onChange={(e) => setListingForm({ ...listingForm, category: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  required
                  placeholder="Essence (Kambala, Sapelli...)"
                  value={listingForm.species}
                  onChange={(e) => setListingForm({ ...listingForm, species: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  required
                  type="number"
                  step="0.01"
                  placeholder="Prix unitaire ($) *"
                  value={listingForm.price}
                  onChange={(e) => setListingForm({ ...listingForm, price: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  required
                  type="number"
                  placeholder="Quantité disponible *"
                  value={listingForm.availableQty}
                  onChange={(e) => setListingForm({ ...listingForm, availableQty: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  required
                  placeholder="Ville *"
                  value={listingForm.city}
                  onChange={(e) => setListingForm({ ...listingForm, city: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
                <input
                  placeholder="Conditions de livraison"
                  value={listingForm.deliveryTerms}
                  onChange={(e) => setListingForm({ ...listingForm, deliveryTerms: e.target.value })}
                  className="px-3 py-2 border border-neutral-300"
                />
              </div>

              <div className="p-3 bg-[#FAFAFB] border border-neutral-200 space-y-2">
                <label className="inline-flex items-center gap-2 font-semibold text-forest-800 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? "Téléversement..." : "Ajouter une photo produit (JPG/PNG/WebP, max 5 Mo)"}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
                {listingForm.images.length > 0 && (
                  <p className="text-[11px] text-neutral-600">{listingForm.images.length} image(s) prête(s)</p>
                )}
              </div>

              <textarea
                rows={2}
                placeholder="Description du bois..."
                value={listingForm.description}
                onChange={(e) => setListingForm({ ...listingForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewListingOpen(false)}
                  className="px-4 py-2 border border-neutral-300 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-forest-700 text-white font-bold uppercase cursor-pointer"
                >
                  Publier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
