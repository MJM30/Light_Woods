import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import {
  CashCategory,
  CashTransactionType,
  PaymentMethod,
  PurchaseStatus,
  StockMovementType,
} from "@prisma/client";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";

const patchPurchaseSchema = z.object({
  action: z.enum(["RECEIVE", "RECORD_PAYMENT", "CANCEL"]),
  receptions: z
    .array(
      z.object({
        itemId: z.string(),
        quantityReceivedNow: z.number().nonnegative(),
      })
    )
    .optional(),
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
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.managePurchases)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchPurchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Requête invalide" },
        { status: 400 }
      );
    }

    const { action, receptions, paymentAmount, paymentMethod, cashAccountId, note } =
      parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.findUnique({
        where: { id },
        include: { items: { include: { product: true } } },
      });
      if (!purchase) throw new Error("Achat introuvable.");

      if (action === "RECEIVE") {
        if (purchase.status === PurchaseStatus.ANNULEE) {
          throw new Error("Impossible de réceptionner un achat annulé.");
        }
        if (!receptions || receptions.length === 0) {
          throw new Error("Aucune quantité à réceptionner.");
        }

        for (const rec of receptions) {
          if (rec.quantityReceivedNow <= 0) continue;
          const item = purchase.items.find((i) => i.id === rec.itemId);
          if (!item) continue;

          const remainingToReceive =
            Number(item.orderedQty) - Number(item.receivedQty);
          const qty = Math.min(rec.quantityReceivedNow, remainingToReceive);
          if (qty <= 0) continue;

          await tx.purchaseItem.update({
            where: { id: item.id },
            data: { receivedQty: { increment: qty } },
          });

          const prev = Number(item.product.stockQuantity);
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
              reason: `Réception achat ${purchase.reference}`,
              referenceType: "PURCHASE",
              referenceCode: purchase.reference,
              purchaseId: purchase.id,
              userId: session.userId,
            },
          });
        }

        const refreshedItems = await tx.purchaseItem.findMany({
          where: { purchaseId: purchase.id },
        });
        const allReceived = refreshedItems.every(
          (i) => Number(i.receivedQty) >= Number(i.orderedQty)
        );
        const anyReceived = refreshedItems.some((i) => Number(i.receivedQty) > 0);
        const newStatus = allReceived
          ? PurchaseStatus.RECUE
          : anyReceived
            ? PurchaseStatus.PARTIELLEMENT_RECUE
            : purchase.status;

        return tx.purchase.update({
          where: { id },
          data: { status: newStatus },
        });
      }

      if (action === "RECORD_PAYMENT") {
        if (!paymentAmount || paymentAmount <= 0) {
          throw new Error("Montant invalide.");
        }
        const remaining = Number(purchase.totalAmount) - Number(purchase.paidAmount);
        if (paymentAmount > remaining + 0.01) {
          throw new Error(
            `Le montant dépasse le restant dû (${remaining.toFixed(2)} €).`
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
            type: CashTransactionType.SORTIE,
            category: CashCategory.PAIEMENT_FOURNISSEUR,
            amount: paymentAmount,
            paymentMethod: paymentMethod || PaymentMethod.VIREMENT,
            note: note?.trim() || `Paiement fournisseur ${purchase.reference}`,
            purchaseId: purchase.id,
            userId: session.userId,
          },
        });

        await tx.cashAccount.update({
          where: { id: targetAccountId },
          data: { balance: { decrement: paymentAmount } },
        });

        return tx.purchase.update({
          where: { id },
          data: { paidAmount: { increment: paymentAmount } },
        });
      }

      if (action === "CANCEL") {
        return tx.purchase.update({
          where: { id },
          data: { status: PurchaseStatus.ANNULEE },
        });
      }

      throw new Error("Action non reconnue.");
    });

    await logAudit({
      userId: session.userId,
      action,
      entityType: "PURCHASE",
      entityId: updated.id,
      details: `${action} sur achat ${updated.reference}`,
    });

    return NextResponse.json({ purchase: updated });
  } catch (error) {
    console.error("Erreur mise à jour achat:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la mise à jour de l'achat.",
      },
      { status: 400 }
    );
  }
}
