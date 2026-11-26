import { prisma } from "@/lib/prisma";
import StorefrontClient from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let products: {
    id: string;
    sku: string;
    name: string;
    category: string;
    species: string;
    lengthCm: number | null;
    widthCm: number | null;
    thicknessMm: number | null;
    unit: string;
    salePrice: number;
    stockQuantity: number;
    condition: string;
    description: string | null;
    warehouse: { name: string };
  }[] = [];

  try {
    const dbProducts = await prisma.product.findMany({
      where: { isArchived: false, isPublished: true },
      include: { warehouse: { select: { name: true } } },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    products = dbProducts.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      species: p.species,
      lengthCm: p.lengthCm,
      widthCm: p.widthCm,
      thicknessMm: p.thicknessMm,
      unit: p.unit,
      salePrice: Number(p.salePrice),
      stockQuantity: Number(p.stockQuantity),
      condition: p.condition,
      description: p.description,
      warehouse: p.warehouse,
    }));
  } catch {
    // Si la base n'est pas encore initialisée, la vitrine reste accessible
    products = [];
  }

  return <StorefrontClient initialProducts={products} />;
}
