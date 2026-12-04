import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, isDatabaseReachable } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { WoodCondition, WoodUnit } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { DEMO_PRODUCTS, DEMO_WAREHOUSES } from "@/lib/demo-data";

const productSchema = z.object({
  sku: z.string().min(2, "Référence SKU requise"),
  name: z.string().min(2, "Nom du produit requis"),
  category: z.string().min(2, "Catégorie requise"),
  species: z.string().min(2, "Essence de bois requise"),
  lengthCm: z.number().nonnegative().nullable().optional(),
  widthCm: z.number().nonnegative().nullable().optional(),
  thicknessMm: z.number().nonnegative().nullable().optional(),
  unit: z.nativeEnum(WoodUnit).default(WoodUnit.PIECE),
  purchasePrice: z.number().nonnegative(),
  salePrice: z.number().nonnegative(),
  stockQuantity: z.number().nonnegative().default(0),
  minStockLevel: z.number().nonnegative().default(10),
  warehouseId: z.string().min(1, "Dépôt requis"),
  condition: z.nativeEnum(WoodCondition).default(WoodCondition.SEC),
  description: z.string().optional(),
  isPublished: z.boolean().default(true),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const category = searchParams.get("category") || "";
  const warehouseId = searchParams.get("warehouseId") || "";
  const lowStockOnly = searchParams.get("lowStock") === "true";

  try {
    if (!(await isDatabaseReachable())) {
      throw new Error("DB_OFFLINE");
    }
    const [products, warehouses] = await Promise.all([
      prisma.product.findMany({
        where: {
          isArchived: false,
          ...(category ? { category } : {}),
          ...(warehouseId ? { warehouseId } : {}),
          ...(search
            ? {
                OR: [
                  { name: { contains: search, mode: "insensitive" } },
                  { sku: { contains: search, mode: "insensitive" } },
                  { species: { contains: search, mode: "insensitive" } },
                  { category: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          warehouse: { select: { id: true, name: true } },
        },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      }),
      prisma.warehouse.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    ]);

    let formatted = products.map((p) => ({
      ...p,
      purchasePrice: Number(p.purchasePrice),
      salePrice: Number(p.salePrice),
      stockQuantity: Number(p.stockQuantity),
      minStockLevel: Number(p.minStockLevel),
    }));

    if (lowStockOnly) {
      formatted = formatted.filter((p) => p.stockQuantity <= p.minStockLevel);
    }

    return NextResponse.json({ products: formatted, warehouses });
  } catch {
    return NextResponse.json({ products: DEMO_PRODUCTS, warehouses: DEMO_WAREHOUSES });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageCatalog)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: {
        ...parsed.data,
        sku: parsed.data.sku.trim().toUpperCase(),
        name: parsed.data.name.trim(),
        category: parsed.data.category.trim(),
        species: parsed.data.species.trim(),
        description: parsed.data.description?.trim() || null,
      },
      include: { warehouse: true },
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "PRODUCT",
      entityId: product.id,
      details: `Création produit ${product.sku} - ${product.name}`,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Erreur création produit:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du produit (SKU peut-être déjà utilisé)." },
      { status: 400 }
    );
  }
}
