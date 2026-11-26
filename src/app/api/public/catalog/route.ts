import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: {
        isArchived: false,
        isPublished: true,
      },
      include: {
        warehouse: { select: { name: true } },
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });

    return NextResponse.json({
      products: products.map((p) => ({
        ...p,
        purchasePrice: Number(p.purchasePrice),
        salePrice: Number(p.salePrice),
        stockQuantity: Number(p.stockQuantity),
        minStockLevel: Number(p.minStockLevel),
      })),
    });
  } catch (error) {
    console.error("Erreur catalogue public:", error);
    return NextResponse.json(
      { error: "Impossible de charger le catalogue." },
      { status: 500 }
    );
  }
}
