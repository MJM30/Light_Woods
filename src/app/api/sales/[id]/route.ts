import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import {
  CashCategory,
  CashTransactionType,
  PaymentMethod,
  SaleStatus,
  StockMovementType,
} from "@prisma/client";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";

const patchSaleSchema = z.object({
  action: z.enum(["UPDATE_STATUS", "RECORD_PAYMENT", "CANCEL"]),
  status: z.nativeEnum(SaleStatus).optional(),
  paymentAmount: z.number().positive().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  cashAccountId: z.string().optional(),
  note: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageSales)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSaleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Requête invalide" },
        { status: 400 }
      );
    }

    const { action, status, paymentAmount, paymentMethod, cashAccountId, note } =
      parsed.data;

    const updatedSale = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id },
        include: { items: { include: { product: true } } },
      });
      if (!sale) throw new Error("Vente introuvable.");

      if (action === "UPDATE_STATUS" && status) {
        if (sale.status === SaleStatus.ANNULEE) {
          throw new Error("Impossible de modifier une vente annulée.");
        }

        const needsStockDeduction =
          !sale.stockDeducted &&
          (status === SaleStatus.CONFIRMEE || status === SaleStatus.LIVREE);

        if (needsStockDeduction) {
          for (const item of sale.items) {
            const avail = Number(item.product.stockQuantity);
            const qty = Number(item.quantity);
            if (avail < qty) {
              throw new Error(
                `Stock insuffisant pour ${item.product.name} (disponible : ${avail}, demandé : ${qty}).`
              );
            }
          }
          for (const item of sale.items) {
            const prev = Number(item.product.stockQuantity);
            const qty = Number(item.quantity);
            const next = prev - qty;
            await tx.product.update({
              where: { id: item.productId },
              data: { stockQuantity: next },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                warehouseId: item.product.warehouseId,
                type: StockMovementType.SORTIE,
                quantity: qty,
                previousStock: prev,
                newStock: next,
                reason: `Validation vente ${sale.reference} (${status})`,
                referenceType: "SALE",
                referenceCode: sale.reference,
                saleId: sale.id,
                userId: session.userId,
              },
            });
          }
        }

        return tx.sale.update({
          where: { id },
          data: {
            status,
            stockDeducted: sale.stockDeducted || needsStockDeduction,
          },
        });
      }

      if (action === "RECORD_PAYMENT") {
        if (!paymentAmount || paymentAmount <= 0) {
          throw new Error("Montant de paiement invalide.");
        }
        if (sale.status === SaleStatus.ANNULEE) {
          throw new Error("Impossible d'encaisser une vente annulée.");
        }
        const remaining = Number(sale.totalAmount) - Number(sale.paidAmount);
        if (paymentAmount > remaining + 0.01) {
          throw new Error(
            `Le montant dépasse le solde restant dû (${remaining.toFixed(2)} €).`
          );
        }

        let targetAccountId = cashAccountId;
        if (!targetAccountId) {
          const acc = await tx.cashAccount.findFirst({
            where: { isActive: true },
            orderBy: { createdAt: "asc" },
          });
          if (!acc) throw new Error("Aucun compte de trésorerie actif.");
          targetAccountId = acc.id;
        }

        await tx.cashTransaction.create({
          data: {
            reference: generateReference("TRS"),
            accountId: targetAccountId,
            type: CashTransactionType.ENTREE,
            category: CashCategory.ENCAISSEMENT_VENTE,
            amount: paymentAmount,
            paymentMethod: paymentMethod || sale.paymentMethod,
            note: note?.trim() || `Paiement sur vente ${sale.reference}`,
            saleId: sale.id,
            userId: session.userId,
          },
        });

        await tx.cashAccount.update({
          where: { id: targetAccountId },
          data: { balance: { increment: paymentAmount } },
        });

        return tx.sale.update({
          where: { id },
          data: { paidAmount: { increment: paymentAmount } },
        });
      }

      if (action === "CANCEL") {
        if (sale.status === SaleStatus.ANNULEE) {
          throw new Error("Cette vente est déjà annulée.");
        }

        // Restituer le stock si déjà déduit
        if (sale.stockDeducted) {
          for (const item of sale.items) {
            const prev = Number(item.product.stockQuantity);
            const qty = Number(item.quantity);
            const next = prev + qty;
            await tx.product.update({
              where: { id: item.productId },
              data: { stockQuantity: next },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                warehouseId: item.product.warehouseId,
                type: StockMovementType.ENTREE,
                quantity: qty,
                previousStock: prev,
                newStock: next,
                reason: `Annulation vente ${sale.reference} — retour en stock`,
                referenceType: "CANCELLATION",
                referenceCode: sale.reference,
                saleId: sale.id,
                userId: session.userId,
              },
            });
          }
        }

        return tx.sale.update({
          where: { id },
          data: {
            status: SaleStatus.ANNULEE,
            stockDeducted: false,
            notes: sale.notes
              ? `${sale.notes}\n[Annulée] ${note || ""}`.trim()
              : `[Annulée] ${note || ""}`.trim(),
          },
        });
      }

      throw new Error("Action non reconnue.");
    });

    await logAudit({
      userId: session.userId,
      action: action === "CANCEL" ? "CANCEL" : action === "RECORD_PAYMENT" ? "PAYMENT" : "UPDATE",
      entityType: "SALE",
      entityId: updatedSale.id,
      details: `${action} sur vente ${updatedSale.reference}`,
    });

    return NextResponse.json({ sale: updatedSale });
  } catch (error) {
    console.error("Erreur mise à jour vente:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la mise à jour de la vente.",
      },
      { status: 400 }
    );
  }
}
