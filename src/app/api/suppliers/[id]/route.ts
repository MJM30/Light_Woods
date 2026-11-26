import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const updateSupplierSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(6).optional(),
  email: z.string().email().optional().or(z.literal("")),
  contactPerson: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  woodTypes: z.string().optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageSuppliers)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSupplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const updated = await prisma.supplier.update({
      where: { id },
      data: {
        ...parsed.data,
        email:
          parsed.data.email === ""
            ? null
            : parsed.data.email?.toLowerCase().trim(),
      },
    });

    await logAudit({
      userId: session.userId,
      action: parsed.data.isArchived !== undefined ? "ARCHIVE" : "UPDATE",
      entityType: "SUPPLIER",
      entityId: updated.id,
      details: `Mise à jour fournisseur ${updated.code} - ${updated.name}`,
    });

    return NextResponse.json({ supplier: updated });
  } catch (error) {
    console.error("Erreur mise à jour fournisseur:", error);
    return NextResponse.json(
      { error: "Impossible de modifier ce fournisseur." },
      { status: 500 }
    );
  }
}
