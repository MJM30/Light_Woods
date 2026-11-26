import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { CustomerType, PaymentMethod, SaleChannel, SaleStatus } from "@prisma/client";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";

const onlineOrderSchema = z.object({
  customerName: z.string().min(2, "Nom ou raison sociale requis"),
  customerType: z.nativeEnum(CustomerType).default(CustomerType.PARTICULIER),
  phone: z.string().min(6, "Téléphone requis"),
  email: z.string().email("E-mail invalide").optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().optional(),
  purchasePurpose: z.string().min(2, "Précisez votre projet ou motif d'achat"),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.VIREMENT),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().positive("Quantité invalide"),
      })
    )
    .min(1, "Ajoutez au moins un produit à votre commande"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = onlineOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Formulaire incomplet" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      // Rechercher un client existant par téléphone ou e-mail, sinon le créer
      let customer = await tx.customer.findFirst({
        where: {
          OR: [
            { phone: data.phone.trim() },
            ...(data.email ? [{ email: data.email.toLowerCase().trim() }] : []),
          ],
          isArchived: false,
        },
      });

      if (!customer) {
        const count = await tx.customer.count();
        const code = `CLI-${String(count + 1).padStart(4, "0")}`;
        customer = await tx.customer.create({
          data: {
            code,
            name: data.customerName.trim(),
            type: data.customerType,
            phone: data.phone.trim(),
            email: data.email ? data.email.toLowerCase().trim() : null,
            address: data.address?.trim() || null,
            city: data.city?.trim() || null,
            purchasePurpose: data.purchasePurpose.trim(),
            notes: "Client enregistré via commande en ligne.",
          },
        });
      } else if (data.purchasePurpose) {
        await tx.customer.update({
          where: { id: customer.id },
          data: { purchasePurpose: data.purchasePurpose.trim() },
        });
      }

      // Vérifier les produits et calculer les montants
      const productIds = data.items.map((i) => i.productId);
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds }, isArchived: false },
      });

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      let subtotal = 0;

      const saleItemsData = data.items.map((item) => {
        const prod = productMap.get(item.productId);
        if (!prod) {
          throw new Error("Un des produits sélectionnés n'est plus disponible.");
        }
        const unitPrice = Number(prod.salePrice);
        const totalPrice = unitPrice * item.quantity;
        subtotal += totalPrice;
        return {
          productId: prod.id,
          quantity: item.quantity,
          unitPrice,
          discount: 0,
          totalPrice,
        };
      });

      const taxRate = 20;
      const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
      const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
      const reference = generateReference("WEB");

      const sale = await tx.sale.create({
        data: {
          reference,
          channel: SaleChannel.EN_LIGNE,
          status: SaleStatus.DEVIS,
          customerId: customer.id,
          purchasePurpose: data.purchasePurpose.trim(),
          subtotal,
          discountAmount: 0,
          taxRate,
          taxAmount,
          extraFees: 0,
          totalAmount,
          paidAmount: 0,
          paymentMethod: data.paymentMethod,
          stockDeducted: false,
          notes: data.notes?.trim()
            ? `[Commande en ligne] ${data.notes.trim()}`
            : "Commande / demande de devis passée sur le site web Light Woods.",
          items: {
            create: saleItemsData,
          },
        },
        include: {
          customer: true,
          items: { include: { product: true } },
        },
      });

      return sale;
    });

    await logAudit({
      action: "CREATE",
      entityType: "SALE",
      entityId: result.id,
      details: `Nouvelle commande en ligne ${result.reference} par ${result.customer.name}`,
    });

    return NextResponse.json(
      {
        reference: result.reference,
        totalAmount: Number(result.totalAmount),
        message: "Votre commande a bien été enregistrée et transmise à notre équipe.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur commande en ligne:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'enregistrement de votre commande.",
      },
      { status: 400 }
    );
  }
}
