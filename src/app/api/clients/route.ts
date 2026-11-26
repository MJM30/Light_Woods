import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { CustomerType } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { DEMO_CLIENTS } from "@/lib/demo-data";

const createCustomerSchema = z.object({
  name: z.string().min(2, "Nom ou raison sociale requis"),
  type: z.nativeEnum(CustomerType).default(CustomerType.PARTICULIER),
  phone: z.string().min(6, "Téléphone requis"),
  email: z.string().email("E-mail invalide").optional().or(z.literal("")),
  secondaryContact: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  contactPerson: z.string().optional(),
  purchasePurpose: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const type = searchParams.get("type") || "";
  const showArchived = searchParams.get("archived") === "true";

  try {
    const customers = await prisma.customer.findMany({
      where: {
        isArchived: showArchived,
        ...(type ? { type: type as CustomerType } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { purchasePurpose: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        sales: {
          where: { status: { not: "ANNULEE" } },
          select: {
            id: true,
            reference: true,
            status: true,
            channel: true,
            saleDate: true,
            totalAmount: true,
            paidAmount: true,
            purchasePurpose: true,
          },
          orderBy: { saleDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      customers: customers.map((c) => {
        const totalBilled = c.sales
          .filter((s) => s.status !== "DEVIS")
          .reduce((acc, s) => acc + Number(s.totalAmount), 0);
        const totalPaid = c.sales
          .filter((s) => s.status !== "DEVIS")
          .reduce((acc, s) => acc + Number(s.paidAmount), 0);
        return {
          ...c,
          totalBilled,
          totalPaid,
          balanceDue: Math.max(0, totalBilled - totalPaid),
          salesCount: c.sales.length,
          sales: c.sales.map((s) => ({
            ...s,
            totalAmount: Number(s.totalAmount),
            paidAmount: Number(s.paidAmount),
          })),
        };
      }),
    });
  } catch {
    return NextResponse.json({ customers: DEMO_CLIENTS });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageClients)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const count = await prisma.customer.count();
    const code = `CLI-${String(count + 1).padStart(4, "0")}`;

    const customer = await prisma.customer.create({
      data: {
        code,
        name: parsed.data.name.trim(),
        type: parsed.data.type,
        phone: parsed.data.phone.trim(),
        email: parsed.data.email ? parsed.data.email.trim().toLowerCase() : null,
        secondaryContact: parsed.data.secondaryContact?.trim() || null,
        address: parsed.data.address?.trim() || null,
        city: parsed.data.city?.trim() || null,
        contactPerson: parsed.data.contactPerson?.trim() || null,
        purchasePurpose: parsed.data.purchasePurpose?.trim() || null,
        notes: parsed.data.notes?.trim() || null,
      },
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "CUSTOMER",
      entityId: customer.id,
      details: `Création client ${customer.code} - ${customer.name}`,
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error("Erreur création client:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du client." },
      { status: 500 }
    );
  }
}
