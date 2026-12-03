import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPaymentProvidersStatus } from "@/lib/payments";
import {
  DEMO_COMMISSION_RATE,
  DEMO_LISTINGS,
  DEMO_SHOPS,
} from "@/lib/marketplace-demo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim().toLowerCase() || "";
  const category = searchParams.get("category") || "";
  const species = searchParams.get("species") || "";
  const country = searchParams.get("country") || "";
  const city = searchParams.get("city") || "";
  const minPrice = Number(searchParams.get("minPrice") || 0);
  const maxPrice = Number(searchParams.get("maxPrice") || 0);
  const minQty = Number(searchParams.get("minQty") || 0);
  const verifiedOnly = searchParams.get("verifiedOnly") === "true";
  const sort = searchParams.get("sort") || "recent";

  const paymentProviders = getPaymentProvidersStatus();

  try {
    const [settings, listings, shops] = await Promise.all([
      prisma.platformSettings.findUnique({ where: { id: "default" } }),
      prisma.listing.findMany({
        where: {
          status: "ACTIF",
          shop: {
            status: verifiedOnly ? "VERIFIE" : { in: ["VERIFIE", "EN_ATTENTE"] },
          },
          ...(category ? { category } : {}),
          ...(species ? { species: { contains: species, mode: "insensitive" } } : {}),
          ...(country ? { country: { contains: country, mode: "insensitive" } } : {}),
          ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: "insensitive" } },
                  { species: { contains: search, mode: "insensitive" } },
                  { category: { contains: search, mode: "insensitive" } },
                  { city: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          shop: {
            select: {
              id: true,
              slug: true,
              tradeName: true,
              city: true,
              country: true,
              status: true,
              phone: true,
            },
          },
        },
        orderBy:
          sort === "price_asc"
            ? { price: "asc" }
            : sort === "price_desc"
              ? { price: "desc" }
              : { createdAt: "desc" },
      }),
      prisma.sellerShop.findMany({
        where: { status: { in: ["VERIFIE", "EN_ATTENTE"] } },
        include: { _count: { select: { listings: true, orders: true } } },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      }),
    ]);

    const commissionRate = Number(settings?.commissionRate ?? 10);

    const formatted = listings
      .map((l) => ({
        ...l,
        availableQty: Number(l.availableQty),
        price: Number(l.price),
      }))
      .filter((l) => {
        if (minPrice > 0 && l.price < minPrice) return false;
        if (maxPrice > 0 && l.price > maxPrice) return false;
        if (minQty > 0 && l.availableQty < minQty) return false;
        return true;
      });

    return NextResponse.json({
      commissionRate,
      paymentProviders,
      listings: formatted,
      shops,
    });
  } catch {
    let list = [...DEMO_LISTINGS];
    if (category) list = list.filter((l) => l.category === category);
    if (species) list = list.filter((l) => l.species.toLowerCase().includes(species.toLowerCase()));
    if (country) list = list.filter((l) => l.country.toLowerCase().includes(country.toLowerCase()));
    if (city) list = list.filter((l) => l.city.toLowerCase().includes(city.toLowerCase()));
    if (verifiedOnly) list = list.filter((l) => l.shop.status === "VERIFIE");
    if (minPrice > 0) list = list.filter((l) => l.price >= minPrice);
    if (maxPrice > 0) list = list.filter((l) => l.price <= maxPrice);
    if (minQty > 0) list = list.filter((l) => l.availableQty >= minQty);
    if (search) {
      list = list.filter(
        (l) =>
          l.title.toLowerCase().includes(search) ||
          l.species.toLowerCase().includes(search) ||
          l.city.toLowerCase().includes(search) ||
          l.shop.tradeName.toLowerCase().includes(search)
      );
    }
    if (sort === "price_asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price_desc") list.sort((a, b) => b.price - a.price);

    return NextResponse.json({
      commissionRate: DEMO_COMMISSION_RATE,
      paymentProviders,
      listings: list,
      shops: DEMO_SHOPS,
      demoMode: true,
    });
  }
}
