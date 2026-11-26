import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { WoodCondition, WoodUnit } from "@prisma/client";
import { logAudit } from "@/lib/audit";

const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  category: z.string().min(2).optional(),
  species: z.string().min(2).optional(),
  lengthCm: z.number().nonnegative().nullable().optional(),
  widthCm: z.number().nonnegative().nullable().optional(),
  thicknessMm: z.number().nonnegative().nullable().optional(),
  unit: z.nativeEnum(WoodUnit).optional(),
  purchasePrice: z.number().nonnegative().optional(),
  salePrice: z.number().nonnegative().optional(),
  minStockLevel: z.number().nonnegative().optional(),
  warehouseId: z.string().optional(),
  condition: z.nativeEnum(WoodCondition).optional(),
  description: z.string().optional(),
  isPublished: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageCatalog)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const updated = await prisma.product.update({
      where: { id },
      data: parsed.data,
    });

    await logAudit({
      userId: session.userId,
      action: parsed.data.isArchived ? "ARCHIVE" : "UPDATE",
      entityType: "PRODUCT",
      entityId: updated.id,
      details: `Modification produit ${updated.sku} - ${updated.name}`,
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Erreur modification produit:", error);
    return NextResponse.json(
      { error: "Impossible de modifier ce produit." },
      { status: 500 }
    );
  }
}
