import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { DEMO_SUPPLIERS } from "@/lib/demo-data";

const createSupplierSchema = z.object({
  name: z.string().min(2, "Nom ou raison sociale requis"),
  phone: z.string().min(6, "Téléphone requis"),
  email: z.string().email("E-mail invalide").optional().or(z.literal("")),
  contactPerson: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  woodTypes: z.string().optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const showArchived = searchParams.get("archived") === "true";

  try {
    const suppliers = await prisma.supplier.findMany({
      where: {
        isArchived: showArchived,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
                { woodTypes: { contains: search, mode: "insensitive" } },
                { city: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        purchases: {
          where: { status: { not: "ANNULEE" } },
          select: {
            id: true,
            reference: true,
            status: true,
            orderDate: true,
            totalAmount: true,
            paidAmount: true,
          },
          orderBy: { orderDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      suppliers: suppliers.map((s) => {
        const totalPurchased = s.purchases.reduce((acc, p) => acc + Number(p.totalAmount), 0);
        const totalPaid = s.purchases.reduce((acc, p) => acc + Number(p.paidAmount), 0);
        return {
          ...s,
          totalPurchased,
          totalPaid,
          balanceDue: Math.max(0, totalPurchased - totalPaid),
          purchasesCount: s.purchases.length,
          purchases: s.purchases.map((p) => ({
            ...p,
            totalAmount: Number(p.totalAmount),
            paidAmount: Number(p.paidAmount),
          })),
        };
      }),
    });
  } catch {
    return NextResponse.json({ suppliers: DEMO_SUPPLIERS });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageSuppliers)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createSupplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const count = await prisma.supplier.count();
    const code = `FRN-${String(count + 1).padStart(4, "0")}`;

    const supplier = await prisma.supplier.create({
      data: {
        code,
        name: parsed.data.name.trim(),
        phone: parsed.data.phone.trim(),
        email: parsed.data.email ? parsed.data.email.trim().toLowerCase() : null,
        contactPerson: parsed.data.contactPerson?.trim() || null,
        address: parsed.data.address?.trim() || null,
        city: parsed.data.city?.trim() || null,
        woodTypes: parsed.data.woodTypes?.trim() || null,
        paymentTerms: parsed.data.paymentTerms?.trim() || null,
        notes: parsed.data.notes?.trim() || null,
      },
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "SUPPLIER",
      entityId: supplier.id,
      details: `Création fournisseur ${supplier.code} - ${supplier.name}`,
    });

    return NextResponse.json({ supplier }, { status: 201 });
  } catch (error) {
    console.error("Erreur création fournisseur:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du fournisseur." },
      { status: 500 }
    );
  }
}
