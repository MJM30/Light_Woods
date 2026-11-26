import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { StockMovementType } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { DEMO_STOCK_MOVEMENTS } from "@/lib/demo-data";

const movementSchema = z.object({
  productId: z.string().min(1, "Produit requis"),
  type: z.nativeEnum(StockMovementType),
  quantity: z.number().positive("La quantité doit être supérieure à 0"),
  reason: z.string().min(3, "Motif requis"),
  referenceCode: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId") || "";
  const type = searchParams.get("type") || "";

  try {
    const movements = await prisma.stockMovement.findMany({
      where: {
        ...(productId ? { productId } : {}),
        ...(type ? { type: type as StockMovementType } : {}),
      },
      include: {
        product: { select: { sku: true, name: true, unit: true, species: true } },
        warehouse: { select: { name: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    });

    return NextResponse.json({
      movements: movements.map((m) => ({
        ...m,
        quantity: Number(m.quantity),
        previousStock: Number(m.previousStock),
        newStock: Number(m.newStock),
      })),
    });
  } catch {
    return NextResponse.json({ movements: DEMO_STOCK_MOVEMENTS });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageStock)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = movementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const { productId, type, quantity, reason, referenceCode } = parsed.data;

    const movement = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw new Error("Produit introuvable.");
      }

      const previousStock = Number(product.stockQuantity);
      let newStock = previousStock;

      if (type === StockMovementType.ENTREE) {
        newStock = previousStock + quantity;
      } else if (type === StockMovementType.SORTIE) {
        if (previousStock < quantity) {
          throw new Error(
            `Stock insuffisant pour ${product.name} (disponible : ${previousStock}, demandé : ${quantity}).`
          );
        }
        newStock = previousStock - quantity;
      } else {
        // AJUSTEMENT définit la nouvelle quantité exacte
        newStock = quantity;
      }

      await tx.product.update({
        where: { id: product.id },
        data: { stockQuantity: newStock },
      });

      return tx.stockMovement.create({
        data: {
          productId: product.id,
          warehouseId: product.warehouseId,
          type,
          quantity,
          previousStock,
          newStock,
          reason: reason.trim(),
          referenceType: "MANUAL",
          referenceCode: referenceCode?.trim() || null,
          userId: session.userId,
        },
        include: {
          product: { select: { name: true, sku: true } },
        },
      });
    });

    await logAudit({
      userId: session.userId,
      action: "STOCK_MOVEMENT",
      entityType: "PRODUCT",
      entityId: productId,
      details: `${type} de ${quantity} sur ${movement.product.name} (${reason})`,
    });

    return NextResponse.json({ movement }, { status: 201 });
  } catch (error) {
    console.error("Erreur mouvement stock:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'enregistrement du mouvement de stock.",
      },
      { status: 400 }
    );
  }
}
