import { NextResponse } from "next/server";
import {
  DisputeStatus,
  ListingStatus,
  MarketplaceOrderStatus,
  MarketplacePaymentStatus,
  ShopStatus,
} from "@prisma/client";
import { prisma, isDatabaseReachable } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import {
  DEMO_COMMISSION_RATE,
  DEMO_DISPUTES,
  DEMO_LISTINGS,
  DEMO_MARKETPLACE_ORDERS,
  DEMO_SHOPS,
} from "@/lib/marketplace-demo";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès réservé à l'administrateur Light Woods." }, { status: 403 });
  }

  try {
    if (!(await isDatabaseReachable())) {
      throw new Error("DB_OFFLINE");
    }
    const [settings, shops, listings, orders, disputes] = await Promise.all([
      prisma.platformSettings.findUnique({ where: { id: "default" } }),
      prisma.sellerShop.findMany({
        include: { _count: { select: { listings: true, orders: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.listing.findMany({
        include: { shop: { select: { tradeName: true, status: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.marketplaceOrder.findMany({
        include: {
          buyer: { select: { name: true, email: true } },
          shop: { select: { id: true, tradeName: true, status: true } },
          items: { include: { listing: { select: { title: true, unit: true } } } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.marketplaceDispute.findMany({
        include: {
          order: { select: { reference: true, totalAmount: true } },
          reporter: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const commissionRate = Number(settings?.commissionRate ?? 10);
    const activeOrders = orders.filter(
      (o) => o.orderStatus !== "ANNULEE" && o.orderStatus !== "REMBOURSEE"
    );

    const gmv = activeOrders.reduce((s, o) => s + Number(o.subtotal), 0);
    const totalCommissions = activeOrders.reduce((s, o) => s + Number(o.commissionAmount), 0);
    const totalSellerNet = activeOrders.reduce((s, o) => s + Number(o.sellerNetAmount), 0);
    const unconfirmedCashCount = orders.filter(
      (o) => o.paymentStatus === "A_ENCAISSER" && o.orderStatus !== "ANNULEE"
    ).length;

    return NextResponse.json({
      commissionRate,
      kpis: {
        gmv,
        totalCommissions,
        totalSellerNet,
        pendingShops: shops.filter((s) => s.status === "EN_ATTENTE").length,
        unconfirmedCashCount,
        openDisputes: disputes.filter((d) => d.status === "OUVERT").length,
      },
      shops,
      listings: listings.map((l) => ({
        ...l,
        availableQty: Number(l.availableQty),
        price: Number(l.price),
      })),
      orders: orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        deliveryFee: Number(o.deliveryFee),
        totalAmount: Number(o.totalAmount),
        commissionRate: Number(o.commissionRate),
        commissionAmount: Number(o.commissionAmount),
        sellerNetAmount: Number(o.sellerNetAmount),
        paidAmount: Number(o.paidAmount),
      })),
      disputes: disputes.map((d) => ({
        ...d,
        order: { ...d.order, totalAmount: Number(d.order.totalAmount) },
      })),
    });
  } catch {
    return NextResponse.json({
      demoMode: true,
      commissionRate: DEMO_COMMISSION_RATE,
      kpis: {
        gmv: 3620,
        totalCommissions: 362,
        totalSellerNet: 3258,
        pendingShops: 1,
        unconfirmedCashCount: 1,
        openDisputes: 1,
      },
      shops: DEMO_SHOPS,
      listings: DEMO_LISTINGS,
      orders: DEMO_MARKETPLACE_ORDERS,
      disputes: DEMO_DISPUTES,
    });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès réservé à l'administrateur." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action } = body;

    if (action === "UPDATE_COMMISSION_RATE") {
      const rate = Number(body.commissionRate);
      if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
        return NextResponse.json({ error: "Taux de commission invalide (0 à 50%)." }, { status: 400 });
      }
      const settings = await prisma.platformSettings.upsert({
        where: { id: "default" },
        update: { commissionRate: rate },
        create: { id: "default", commissionRate: rate, currency: "USD" },
      });
      await logAudit({
        userId: session.userId,
        action: "UPDATE",
        entityType: "PLATFORM_SETTINGS",
        entityId: "default",
        details: `Modification du taux de commission Light Woods : ${rate}%`,
      });
      return NextResponse.json({ commissionRate: Number(settings.commissionRate) });
    }

    if (action === "UPDATE_SHOP_STATUS") {
      const shop = await prisma.sellerShop.update({
        where: { id: body.shopId },
        data: { status: body.status as ShopStatus },
      });
      await logAudit({
        userId: session.userId,
        action: "UPDATE",
        entityType: "SELLER_SHOP",
        entityId: shop.id,
        details: `Statut boutique ${shop.tradeName} -> ${shop.status}`,
      });
      return NextResponse.json({ shop });
    }

    if (action === "MODERATE_LISTING") {
      const listing = await prisma.listing.update({
        where: { id: body.listingId },
        data: { status: body.status as ListingStatus },
      });
      await logAudit({
        userId: session.userId,
        action: "MODERATE",
        entityType: "LISTING",
        entityId: listing.id,
        details: `Modération annonce ${listing.title} -> ${listing.status}`,
      });
      return NextResponse.json({ listing });
    }

    if (action === "REFUND_ORDER") {
      const updated = await prisma.$transaction(async (tx) => {
        const order = await tx.marketplaceOrder.findUnique({
          where: { id: body.orderId },
          include: { items: true },
        });
        if (!order) throw new Error("Commande introuvable.");
        if (order.orderStatus === "REMBOURSEE") {
          throw new Error("Cette commande est déjà remboursée.");
        }

        // Restituer le stock si déduit
        if (order.stockDeducted) {
          for (const item of order.items) {
            await tx.listing.update({
              where: { id: item.listingId },
              data: { availableQty: { increment: Number(item.quantity) } },
            });
          }
        }

        // Enregistrer le remboursement et ajuster la commission à 0
        await tx.marketplacePayment.create({
          data: {
            orderId: order.id,
            amount: Number(order.paidAmount) || Number(order.totalAmount),
            method: order.paymentMethod,
            providerStatus: "REMBOURSE",
            isRefund: true,
            note: body.note || "Remboursement validé par l'administrateur Light Woods.",
          },
        });

        return tx.marketplaceOrder.update({
          where: { id: order.id },
          data: {
            orderStatus: MarketplaceOrderStatus.REMBOURSEE,
            paymentStatus: MarketplacePaymentStatus.REMBOURSE,
            commissionAmount: 0,
            sellerNetAmount: 0,
            stockDeducted: false,
          },
        });
      });

      await logAudit({
        userId: session.userId,
        action: "REFUND",
        entityType: "MARKETPLACE_ORDER",
        entityId: updated.id,
        details: `Remboursement et ajustement commission sur ${updated.reference}`,
      });

      return NextResponse.json({ order: updated });
    }

    if (action === "RESOLVE_DISPUTE") {
      const dispute = await prisma.marketplaceDispute.update({
        where: { id: body.disputeId },
        data: {
          status: body.status as DisputeStatus,
          resolutionNote: body.resolutionNote || null,
        },
      });
      return NextResponse.json({ dispute });
    }

    return NextResponse.json({ error: "Action non reconnue." }, { status: 400 });
  } catch (error) {
    console.error("Erreur admin marketplace:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur." },
      { status: 400 }
    );
  }
}
