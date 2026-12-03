import { NextResponse } from "next/server";
import { z } from "zod";
import { MarketplacePaymentMethod, MarketplaceOrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { calculateCommission, initiateMarketplacePayment } from "@/lib/payments";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";
import { DEMO_MARKETPLACE_ORDERS } from "@/lib/marketplace-demo";

const createOrderSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.number().positive("Quantité invalide"),
  deliveryFee: z.number().nonnegative().default(0),
  paymentMethod: z.nativeEnum(MarketplacePaymentMethod),
  deliveryAddress: z.string().min(3, "Adresse de livraison requise"),
  deliveryCity: z.string().min(2, "Ville requise"),
  buyerPhone: z.string().min(6, "Téléphone requis"),
  notes: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Veuillez vous connecter." }, { status: 401 });
  }

  try {
    const orders = await prisma.marketplaceOrder.findMany({
      where: { buyerId: session.userId },
      include: {
        shop: { select: { id: true, tradeName: true, status: true, phone: true } },
        items: {
          include: {
            listing: { select: { title: true, unit: true } },
          },
        },
        payments: true,
        disputes: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      orders: orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        deliveryFee: Number(o.deliveryFee),
        totalAmount: Number(o.totalAmount),
        commissionRate: Number(o.commissionRate),
        commissionAmount: Number(o.commissionAmount),
        sellerNetAmount: Number(o.sellerNetAmount),
        paidAmount: Number(o.paidAmount),
        items: o.items.map((i) => ({
          ...i,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
          totalPrice: Number(i.totalPrice),
        })),
      })),
    });
  } catch {
    return NextResponse.json({ orders: DEMO_MARKETPLACE_ORDERS, demoMode: true });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Connectez-vous ou créez un compte acheteur pour passer commande." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const reference = generateReference("MKP");

    const order = await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findUnique({
        where: { id: data.listingId },
        include: { shop: true },
      });

      if (!listing || listing.status !== "ACTIF") {
        throw new Error("Cette annonce n'est plus disponible.");
      }
      if (listing.shop.status === "SUSPENDU" || listing.shop.status === "REFUSE") {
        throw new Error("Cette boutique n'est pas autorisée à recevoir des commandes.");
      }

      const avail = Number(listing.availableQty);
      if (avail < data.quantity) {
        throw new Error(`Stock insuffisant (disponible : ${avail}, demandé : ${data.quantity}).`);
      }

      const settings = await tx.platformSettings.findUnique({ where: { id: "default" } });
      const rate = Number(settings?.commissionRate ?? 10);

      const unitPrice = Number(listing.price);
      const subtotal = Math.round(unitPrice * data.quantity * 100) / 100;
      const totalAmount = Math.round((subtotal + data.deliveryFee) * 100) / 100;
      const { commissionRate, commissionAmount, sellerNetAmount } = calculateCommission(
        subtotal,
        rate
      );

      const paymentInit = initiateMarketplacePayment({
        method: data.paymentMethod,
        amount: totalAmount,
        orderReference: reference,
      });

      // Décrémenter le stock de l'annonce dans la même transaction
      await tx.listing.update({
        where: { id: listing.id },
        data: { availableQty: avail - data.quantity },
      });

      const created = await tx.marketplaceOrder.create({
        data: {
          reference,
          buyerId: session.userId,
          shopId: listing.shopId,
          subtotal,
          deliveryFee: data.deliveryFee,
          totalAmount,
          commissionRate,
          commissionAmount,
          sellerNetAmount,
          paidAmount: 0,
          paymentMethod: data.paymentMethod,
          paymentStatus: paymentInit.paymentStatus,
          paymentProviderRef: paymentInit.providerRef,
          orderStatus: MarketplaceOrderStatus.EN_ATTENTE,
          deliveryAddress: data.deliveryAddress.trim(),
          deliveryCity: data.deliveryCity.trim(),
          buyerPhone: data.buyerPhone.trim(),
          notes: data.notes?.trim() || null,
          stockDeducted: true,
          items: {
            create: [
              {
                listingId: listing.id,
                quantity: data.quantity,
                unitPrice,
                totalPrice: subtotal,
              },
            ],
          },
          payments: {
            create: [
              {
                amount: totalAmount,
                method: data.paymentMethod,
                providerStatus: paymentInit.providerStatus,
                providerRef: paymentInit.providerRef,
                note: paymentInit.note,
              },
            ],
          },
        },
      });

      return { created, paymentNote: paymentInit.note };
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "MARKETPLACE_ORDER",
      entityId: order.created.id,
      details: `Commande marketplace ${order.created.reference} (Commission ${Number(order.created.commissionRate)}% : ${Number(order.created.commissionAmount)} $)`,
    });

    return NextResponse.json(
      {
        reference: order.created.reference,
        totalAmount: Number(order.created.totalAmount),
        commissionAmount: Number(order.created.commissionAmount),
        sellerNetAmount: Number(order.created.sellerNetAmount),
        paymentStatus: order.created.paymentStatus,
        paymentNote: order.paymentNote,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur commande marketplace:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la création de la commande.",
      },
      { status: 400 }
    );
  }
}
