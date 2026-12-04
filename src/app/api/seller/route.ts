import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ListingStatus,
  MarketplaceOrderStatus,
  MarketplacePaymentStatus,
  WoodCondition,
  WoodUnit,
} from "@prisma/client";
import { prisma, isDatabaseReachable } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import {
  DEMO_COMMISSION_RATE,
  DEMO_INQUIRIES,
  DEMO_LISTINGS,
  DEMO_MARKETPLACE_ORDERS,
  DEMO_SHOPS,
} from "@/lib/marketplace-demo";
import { demoStore } from "@/lib/demo-store";

const listingSchema = z.object({
  title: z.string().min(3, "Titre requis"),
  sku: z.string().min(2, "SKU requis"),
  category: z.string().min(2, "Catégorie requise"),
  species: z.string().min(2, "Essence requise"),
  lengthCm: z.number().nonnegative().nullable().optional(),
  widthCm: z.number().nonnegative().nullable().optional(),
  thicknessMm: z.number().nonnegative().nullable().optional(),
  unit: z.nativeEnum(WoodUnit).default(WoodUnit.PIECE),
  availableQty: z.number().nonnegative(),
  price: z.number().positive(),
  condition: z.nativeEnum(WoodCondition).default(WoodCondition.SEC),
  country: z.string().default("RDC"),
  city: z.string().min(2),
  deliveryTerms: z.string().optional(),
  description: z.string().optional(),
  images: z.array(z.string()).default([]),
});

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "VENDEUR" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Accès réservé aux vendeurs." }, { status: 403 });
  }

  try {
    if (!(await isDatabaseReachable())) {
      throw new Error("DB_OFFLINE");
    }
    const shop = await prisma.sellerShop.findUnique({
      where: { ownerId: session.userId },
      include: {
        listings: { orderBy: { createdAt: "desc" } },
        orders: {
          include: {
            buyer: { select: { name: true, email: true } },
            items: { include: { listing: { select: { title: true, unit: true } } } },
          },
          orderBy: { createdAt: "desc" },
        },
        inquiries: {
          include: { listing: { select: { title: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!shop) {
      return NextResponse.json({ shop: null, listings: [], orders: [], inquiries: [], kpis: null });
    }

    const activeOrders = shop.orders.filter(
      (o) => o.orderStatus !== "ANNULEE" && o.orderStatus !== "REMBOURSEE"
    );
    const grossSales = activeOrders.reduce((s, o) => s + Number(o.subtotal), 0);
    const totalCommissions = activeOrders.reduce((s, o) => s + Number(o.commissionAmount), 0);
    const netToReceive = activeOrders.reduce((s, o) => s + Number(o.sellerNetAmount), 0);

    return NextResponse.json({
      shop,
      listings: shop.listings.map((l) => ({
        ...l,
        availableQty: Number(l.availableQty),
        price: Number(l.price),
      })),
      orders: shop.orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        deliveryFee: Number(o.deliveryFee),
        totalAmount: Number(o.totalAmount),
        commissionRate: Number(o.commissionRate),
        commissionAmount: Number(o.commissionAmount),
        sellerNetAmount: Number(o.sellerNetAmount),
        paidAmount: Number(o.paidAmount),
      })),
      inquiries: shop.inquiries,
      kpis: {
        grossSales,
        totalCommissions,
        netToReceive,
        ordersCount: shop.orders.length,
        activeListingsCount: shop.listings.filter((l) => l.status === "ACTIF").length,
      },
    });
  } catch {
    // Si l'utilisateur vient de créer sa propre boutique en mode démo, lui afficher SA boutique (vide au départ)
    const customShop = demoStore.shopsByOwner.get(session.userId);
    if (customShop) {
      const customListings = demoStore.listingsByShop.get(customShop.id) || [];
      return NextResponse.json({
        demoMode: true,
        commissionRate: DEMO_COMMISSION_RATE,
        shop: customShop,
        listings: customListings,
        orders: [],
        inquiries: [],
        kpis: {
          grossSales: 0,
          totalCommissions: 0,
          netToReceive: 0,
          ordersCount: 0,
          activeListingsCount: customListings.filter((l) => l.status === "ACTIF").length,
        },
      });
    }

    // Sinon, compte de démonstration pré-rempli (vendeur@equateur-bois.cd)
    const shop = DEMO_SHOPS.find((s) => s.ownerId === session.userId) || DEMO_SHOPS[0];
    const listings = DEMO_LISTINGS.filter((l) => l.shopId === shop.id);
    const orders = DEMO_MARKETPLACE_ORDERS.filter((o) => o.shopId === shop.id);
    return NextResponse.json({
      demoMode: true,
      commissionRate: DEMO_COMMISSION_RATE,
      shop,
      listings,
      orders,
      inquiries: DEMO_INQUIRIES.filter((i) => i.shopId === shop.id),
      kpis: {
        grossSales: orders.reduce((s, o) => s + o.subtotal, 0),
        totalCommissions: orders.reduce((s, o) => s + o.commissionAmount, 0),
        netToReceive: orders.reduce((s, o) => s + o.sellerNetAmount, 0),
        ordersCount: orders.length,
        activeListingsCount: listings.length,
      },
    });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "VENDEUR" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Accès réservé aux vendeurs." }, { status: 403 });
  }

  try {
    if (!(await isDatabaseReachable())) {
      throw new Error("DB_OFFLINE");
    }
    const shop = await prisma.sellerShop.findUnique({ where: { ownerId: session.userId } });
    if (!shop) {
      return NextResponse.json({ error: "Boutique vendeur introuvable." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = listingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Annonce invalide" },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.create({
      data: {
        ...parsed.data,
        shopId: shop.id,
        sku: parsed.data.sku.trim().toUpperCase(),
      },
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "LISTING",
      entityId: listing.id,
      details: `Nouvelle annonce ${listing.title} (${shop.tradeName})`,
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    console.error("Erreur création annonce:", error);
    return NextResponse.json({ error: "Impossible de créer l'annonce." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "VENDEUR" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Accès réservé aux vendeurs." }, { status: 403 });
  }

  try {
    if (!(await isDatabaseReachable())) {
      throw new Error("DB_OFFLINE");
    }
    const shop = await prisma.sellerShop.findUnique({ where: { ownerId: session.userId } });
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable." }, { status: 404 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === "UPDATE_SHOP") {
      const updated = await prisma.sellerShop.update({
        where: { id: shop.id },
        data: {
          tradeName: body.tradeName ?? shop.tradeName,
          legalName: body.legalName ?? shop.legalName,
          description: body.description ?? shop.description,
          phone: body.phone ?? shop.phone,
          address: body.address ?? shop.address,
          city: body.city ?? shop.city,
          country: body.country ?? shop.country,
          deliveryZones: body.deliveryZones ?? shop.deliveryZones,
          contactPerson: body.contactPerson ?? shop.contactPerson,
          logoUrl: body.logoUrl ?? shop.logoUrl,
          coverImageUrl: body.coverImageUrl ?? shop.coverImageUrl,
        },
      });
      return NextResponse.json({ shop: updated });
    }

    if (action === "UPDATE_LISTING_STATUS") {
      // Vérifier que l'annonce appartient bien à cette boutique
      const existing = await prisma.listing.findFirst({
        where: { id: body.listingId, shopId: shop.id },
      });
      if (!existing) {
        return NextResponse.json({ error: "Annonce introuvable." }, { status: 404 });
      }
      const updated = await prisma.listing.update({
        where: { id: existing.id },
        data: { status: body.status as ListingStatus },
      });
      return NextResponse.json({ listing: updated });
    }

    if (action === "UPDATE_ORDER") {
      const existing = await prisma.marketplaceOrder.findFirst({
        where: { id: body.orderId, shopId: shop.id },
      });
      if (!existing) {
        return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
      }
      const updated = await prisma.marketplaceOrder.update({
        where: { id: existing.id },
        data: {
          ...(body.orderStatus ? { orderStatus: body.orderStatus as MarketplaceOrderStatus } : {}),
          ...(body.confirmCashPayment
            ? {
                paymentStatus: MarketplacePaymentStatus.PAYE,
                paidAmount: existing.totalAmount,
              }
            : {}),
        },
      });
      await logAudit({
        userId: session.userId,
        action: "UPDATE",
        entityType: "MARKETPLACE_ORDER",
        entityId: updated.id,
        details: `Mise à jour vendeur sur ${updated.reference}`,
      });
      return NextResponse.json({ order: updated });
    }

    if (action === "REPLY_INQUIRY") {
      const existing = await prisma.sellerInquiry.findFirst({
        where: { id: body.inquiryId, shopId: shop.id },
      });
      if (!existing) {
        return NextResponse.json({ error: "Demande introuvable." }, { status: 404 });
      }
      const updated = await prisma.sellerInquiry.update({
        where: { id: existing.id },
        data: { sellerReply: String(body.reply || "").trim(), status: "REPONDU" },
      });
      return NextResponse.json({ inquiry: updated });
    }

    return NextResponse.json({ error: "Action non reconnue." }, { status: 400 });
  } catch (error) {
    console.error("Erreur PATCH vendeur:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 400 });
  }
}
