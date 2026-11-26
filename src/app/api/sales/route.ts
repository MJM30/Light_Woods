import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import {
  CashCategory,
  CashTransactionType,
  PaymentMethod,
  SaleChannel,
  SaleStatus,
  StockMovementType,
} from "@prisma/client";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";
import { DEMO_SALES } from "@/lib/demo-data";

const createSaleSchema = z.object({
  customerId: z.string().min(1, "Client requis"),
  channel: z.nativeEnum(SaleChannel).default(SaleChannel.PHYSIQUE),
  status: z.nativeEnum(SaleStatus).default(SaleStatus.CONFIRMEE),
  purchasePurpose: z.string().optional(),
  saleDate: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  discountAmount: z.number().nonnegative().default(0),
  taxRate: z.number().nonnegative().default(20),
  extraFees: z.number().nonnegative().default(0),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.ESPECES),
  initialPayment: z.number().nonnegative().default(0),
  cashAccountId: z.string().optional(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().positive(),
        unitPrice: z.number().nonnegative(),
        discount: z.number().nonnegative().default(0),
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
  const channel = searchParams.get("channel") || "";
  const search = searchParams.get("search")?.trim() || "";

  try {
    const sales = await prisma.sale.findMany({
      where: {
        ...(status ? { status: status as SaleStatus } : {}),
        ...(channel ? { channel: channel as SaleChannel } : {}),
        ...(search
          ? {
              OR: [
                { reference: { contains: search, mode: "insensitive" } },
                { customer: { name: { contains: search, mode: "insensitive" } } },
                { purchasePurpose: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        customer: {
          select: { id: true, code: true, name: true, phone: true, address: true, city: true },
        },
        items: {
          include: {
            product: { select: { id: true, sku: true, name: true, unit: true, species: true } },
          },
        },
        cashTransactions: {
          where: { isCancelled: false },
          orderBy: { transactionDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      sales: sales.map((s) => ({
        ...s,
        subtotal: Number(s.subtotal),
        discountAmount: Number(s.discountAmount),
        taxRate: Number(s.taxRate),
        taxAmount: Number(s.taxAmount),
        extraFees: Number(s.extraFees),
        totalAmount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
        items: s.items.map((i) => ({
          ...i,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
          discount: Number(i.discount),
          totalPrice: Number(i.totalPrice),
        })),
        cashTransactions: s.cashTransactions.map((t) => ({
          ...t,
          amount: Number(t.amount),
        })),
      })),
    });
  } catch {
    return NextResponse.json({ sales: DEMO_SALES });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageSales)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createSaleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const shouldDeductStock =
      data.status === SaleStatus.CONFIRMEE || data.status === SaleStatus.LIVREE;

    const sale = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const itemsToCreate = [];

      for (const item of data.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) {
          throw new Error("Produit introuvable.");
        }
        if (shouldDeductStock && Number(product.stockQuantity) < item.quantity) {
          throw new Error(
            `Stock insuffisant pour ${product.name} (disponible : ${Number(product.stockQuantity)}, demandé : ${item.quantity}).`
          );
        }
        const lineTotal = Math.max(0, item.quantity * item.unitPrice - item.discount);
        subtotal += lineTotal;
        itemsToCreate.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          totalPrice: lineTotal,
          product,
        });
      }

      const taxable = Math.max(0, subtotal - data.discountAmount);
      const taxAmount = Math.round(taxable * (data.taxRate / 100) * 100) / 100;
      const totalAmount =
        Math.round((taxable + taxAmount + data.extraFees) * 100) / 100;
      const paidAmount = Math.min(totalAmount, data.initialPayment);

      const prefix = data.status === SaleStatus.DEVIS ? "DEV" : "VNT";
      const reference = generateReference(prefix);

      const createdSale = await tx.sale.create({
        data: {
          reference,
          channel: data.channel,
          status: data.status,
          customerId: data.customerId,
          purchasePurpose: data.purchasePurpose?.trim() || null,
          saleDate: data.saleDate ? new Date(data.saleDate) : new Date(),
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          subtotal,
          discountAmount: data.discountAmount,
          taxRate: data.taxRate,
          taxAmount,
          extraFees: data.extraFees,
          totalAmount,
          paidAmount,
          paymentMethod: data.paymentMethod,
          stockDeducted: shouldDeductStock,
          notes: data.notes?.trim() || null,
          createdById: session.userId,
          items: {
            create: itemsToCreate.map(({ product: _p, ...rest }) => rest),
          },
        },
        include: { customer: true },
      });

      // Décrémenter le stock si confirmée ou livrée
      if (shouldDeductStock) {
        for (const item of itemsToCreate) {
          const prev = Number(item.product.stockQuantity);
          const next = prev - item.quantity;
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQuantity: next },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              warehouseId: item.product.warehouseId,
              type: StockMovementType.SORTIE,
              quantity: item.quantity,
              previousStock: prev,
              newStock: next,
              reason: `Sortie sur vente ${reference}`,
              referenceType: "SALE",
              referenceCode: reference,
              saleId: createdSale.id,
              userId: session.userId,
            },
          });
        }
      }

      // Enregistrer le paiement initial en trésorerie
      if (paidAmount > 0) {
        let accountId = data.cashAccountId;
        if (!accountId) {
          const defaultAcc = await tx.cashAccount.findFirst({
            where: { isActive: true },
            orderBy: { createdAt: "asc" },
          });
          if (!defaultAcc) throw new Error("Aucun compte de trésorerie configuré.");
          accountId = defaultAcc.id;
        }

        await tx.cashTransaction.create({
          data: {
            reference: generateReference("TRS"),
            accountId,
            type: CashTransactionType.ENTREE,
            category: CashCategory.ENCAISSEMENT_VENTE,
            amount: paidAmount,
            paymentMethod: data.paymentMethod,
            note: `Encaissement initial vente ${reference}`,
            saleId: createdSale.id,
            userId: session.userId,
          },
        });

        await tx.cashAccount.update({
          where: { id: accountId },
          data: { balance: { increment: paidAmount } },
        });
      }

      return createdSale;
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "SALE",
      entityId: sale.id,
      details: `Création ${sale.status} ${sale.reference} (${Number(sale.totalAmount)} €)`,
    });

    return NextResponse.json({ sale }, { status: 201 });
  } catch (error) {
    console.error("Erreur création vente:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la création de la vente.",
      },
      { status: 400 }
    );
  }
}
