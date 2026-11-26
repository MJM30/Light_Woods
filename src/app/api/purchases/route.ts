import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { PurchaseStatus, StockMovementType } from "@prisma/client";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";
import { DEMO_PURCHASES } from "@/lib/demo-data";

const createPurchaseSchema = z.object({
  supplierId: z.string().min(1, "Fournisseur requis"),
  status: z.nativeEnum(PurchaseStatus).default(PurchaseStatus.COMMANDEE),
  orderDate: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  extraFees: z.number().nonnegative().default(0),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        orderedQty: z.number().positive(),
        unitCost: z.number().nonnegative(),
      })
    )
    .min(1, "Ajoutez au moins un produit"),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const search = searchParams.get("search")?.trim() || "";

  try {
    const purchases = await prisma.purchase.findMany({
      where: {
        ...(status ? { status: status as PurchaseStatus } : {}),
        ...(search
          ? {
              OR: [
                { reference: { contains: search, mode: "insensitive" } },
                { supplier: { name: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        supplier: { select: { id: true, code: true, name: true, phone: true } },
        items: {
          include: {
            product: { select: { id: true, sku: true, name: true, unit: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      purchases: purchases.map((p) => ({
        ...p,
        subtotal: Number(p.subtotal),
        extraFees: Number(p.extraFees),
        totalAmount: Number(p.totalAmount),
        paidAmount: Number(p.paidAmount),
        items: p.items.map((i) => ({
          ...i,
          orderedQty: Number(i.orderedQty),
          receivedQty: Number(i.receivedQty),
          unitCost: Number(i.unitCost),
          totalCost: Number(i.totalCost),
        })),
      })),
    });
  } catch {
    return NextResponse.json({ purchases: DEMO_PURCHASES });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.managePurchases)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createPurchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const isReceivedNow = data.status === PurchaseStatus.RECUE;

    const purchase = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const itemsData = data.items.map((item) => {
        const totalCost = Math.round(item.orderedQty * item.unitCost * 100) / 100;
        subtotal += totalCost;
        return {
          productId: item.productId,
          orderedQty: item.orderedQty,
          receivedQty: isReceivedNow ? item.orderedQty : 0,
          unitCost: item.unitCost,
          totalCost,
        };
      });

      const totalAmount = Math.round((subtotal + data.extraFees) * 100) / 100;
      const reference = generateReference("ACH");

      const created = await tx.purchase.create({
        data: {
          reference,
          status: data.status,
          supplierId: data.supplierId,
          orderDate: data.orderDate ? new Date(data.orderDate) : new Date(),
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          subtotal,
          extraFees: data.extraFees,
          totalAmount,
          paidAmount: 0,
          notes: data.notes?.trim() || null,
          createdById: session.userId,
          items: { create: itemsData },
        },
      });

      if (isReceivedNow) {
        for (const item of itemsData) {
          const prod = await tx.product.findUnique({ where: { id: item.productId } });
          if (!prod) continue;
          const prev = Number(prod.stockQuantity);
          const next = prev + item.orderedQty;
          await tx.product.update({
            where: { id: prod.id },
            data: { stockQuantity: next, purchasePrice: item.unitCost },
          });
          await tx.stockMovement.create({
            data: {
              productId: prod.id,
              warehouseId: prod.warehouseId,
              type: StockMovementType.ENTREE,
              quantity: item.orderedQty,
              previousStock: prev,
              newStock: next,
              reason: `Réception achat ${reference}`,
              referenceType: "PURCHASE",
              referenceCode: reference,
              purchaseId: created.id,
              userId: session.userId,
            },
          });
        }
      }

      return created;
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "PURCHASE",
      entityId: purchase.id,
      details: `Création achat ${purchase.reference} (${Number(purchase.totalAmount)} €)`,
    });

    return NextResponse.json({ purchase }, { status: 201 });
  } catch (error) {
    console.error("Erreur création achat:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de l'achat." },
      { status: 400 }
    );
  }
}
