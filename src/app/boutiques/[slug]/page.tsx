import Link from "next/link";
import { BadgeCheck, MapPin, Phone, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { DEMO_LISTINGS, DEMO_SHOPS } from "@/lib/marketplace-demo";
import { formatCurrency, formatNumber, UNIT_LABELS } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BoutiqueDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let shop = null;
  let listings: {
    id: string;
    title: string;
    species: string;
    category: string;
    price: number;
    availableQty: number;
    unit: string;
    images: string[];
  }[] = [];

  try {
    const dbShop = await prisma.sellerShop.findUnique({
      where: { slug },
      include: { listings: { where: { status: "ACTIF" } } },
    });
    if (dbShop) {
      shop = dbShop;
      listings = dbShop.listings.map((l) => ({
        id: l.id,
        title: l.title,
        species: l.species,
        category: l.category,
        price: Number(l.price),
        availableQty: Number(l.availableQty),
        unit: l.unit,
        images: l.images,
      }));
    }
  } catch {
    const demo = DEMO_SHOPS.find((s) => s.slug === slug);
    if (demo) {
      shop = demo;
      listings = DEMO_LISTINGS.filter((l) => l.shopId === demo.id);
    }
  }

  if (!shop) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <PublicHeader />
        <main className="flex-1 max-w-4xl mx-auto p-12 text-center space-y-4">
          <h1 className="text-2xl font-bold text-wood-950">Boutique introuvable</h1>
          <Link href="/marketplace" className="inline-block px-5 py-2 bg-forest-700 text-white text-xs font-bold uppercase">
            Retour à la marketplace
          </Link>
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <PublicHeader />

      <section
        className="relative bg-cover bg-center py-14 text-white"
        style={{ backgroundImage: `url('${shop.coverImageUrl || "/images/hero-charpente.jpg"}')` }}
      >
        <div className="absolute inset-0 bg-wood-950/75" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <Link href="/marketplace" className="inline-flex items-center gap-1 text-xs text-wood-300 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Retour à la marketplace
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold">{shop.tradeName}</h1>
            {shop.status === "VERIFIE" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-forest-700 text-white text-xs font-bold">
                <BadgeCheck className="w-4 h-4" /> Entreprise vérifiée
              </span>
            )}
          </div>
          <p className="text-sm text-neutral-200 max-w-2xl">{shop.description}</p>
          <div className="flex flex-wrap gap-5 text-xs text-neutral-300 pt-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-wood-300" /> {shop.address}, {shop.city} ({shop.country})
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-wood-300" /> {shop.phone}
            </span>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <h2 className="text-xl font-bold text-wood-950 mb-6">
          Annonces de {shop.tradeName} ({listings.length})
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((l) => (
            <div key={l.id} className="border border-neutral-200 bg-white">
              <div className="h-48 bg-wood-50 overflow-hidden">
                <img
                  src={l.images[0] || "/images/hero-charpente.jpg"}
                  alt={l.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <span className="text-[11px] font-bold text-forest-700 uppercase">{l.category}</span>
                <h3 className="font-bold text-wood-950">{l.title}</h3>
                <p className="text-xs text-neutral-600">
                  {l.species} • Dispo : {formatNumber(l.availableQty)} {UNIT_LABELS[l.unit]}
                </p>
                <div className="pt-2 flex items-center justify-between">
                  <span className="text-base font-extrabold text-forest-800">
                    {formatCurrency(l.price)}
                  </span>
                  <Link
                    href="/marketplace"
                    className="px-3.5 py-1.5 bg-forest-700 text-white text-xs font-bold uppercase"
                  >
                    Commander
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
