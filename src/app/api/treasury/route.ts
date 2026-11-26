import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, ROLE_PERMISSIONS } from "@/lib/auth";
import { CashCategory, CashTransactionType, PaymentMethod } from "@prisma/client";
import { generateReference } from "@/lib/format";
import { logAudit } from "@/lib/audit";
import { DEMO_TREASURY } from "@/lib/demo-data";

const createTxSchema = z.object({
  accountId: z.string().min(1, "Compte / caisse requis"),
  type: z.nativeEnum(CashTransactionType),
  category: z.nativeEnum(CashCategory),
  amount: z.number().positive("Montant supérieur à 0 requis"),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.ESPECES),
  transactionDate: z.string().optional(),
  note: z.string().min(3, "Veuillez renseigner un motif ou une note"),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "";
  const accountId = searchParams.get("accountId") || "";

  try {
    const [accounts, transactions] = await Promise.all([
      prisma.cashAccount.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
      prisma.cashTransaction.findMany({
        where: {
          isCancelled: false,
          ...(type ? { type: type as CashTransactionType } : {}),
          ...(accountId ? { accountId } : {}),
        },
        include: {
          account: { select: { name: true, type: true } },
          sale: { select: { reference: true } },
          purchase: { select: { reference: true } },
          user: { select: { name: true } },
        },
        orderBy: { transactionDate: "desc" },
        take: 200,
      }),
    ]);

    const totalIn = transactions
      .filter((t) => t.type === "ENTREE")
      .reduce((acc, t) => acc + Number(t.amount), 0);
    const totalOut = transactions
      .filter((t) => t.type === "SORTIE")
      .reduce((acc, t) => acc + Number(t.amount), 0);

    return NextResponse.json({
      accounts: accounts.map((a) => ({ ...a, balance: Number(a.balance) })),
      transactions: transactions.map((t) => ({ ...t, amount: Number(t.amount) })),
      summary: {
        totalIn,
        totalOut,
        netFlow: totalIn - totalOut,
        totalBalance: accounts.reduce((acc, a) => acc + Number(a.balance), 0),
      },
    });
  } catch {
    return NextResponse.json(DEMO_TREASURY);
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageTreasury)) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createTxSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const reference = generateReference("TRS");

    const txRecord = await prisma.$transaction(async (tx) => {
      const created = await tx.cashTransaction.create({
        data: {
          reference,
          accountId: data.accountId,
          type: data.type,
          category: data.category,
          amount: data.amount,
          paymentMethod: data.paymentMethod,
          transactionDate: data.transactionDate
            ? new Date(data.transactionDate)
            : new Date(),
          note: data.note.trim(),
          userId: session.userId,
        },
      });

      await tx.cashAccount.update({
        where: { id: data.accountId },
        data: {
          balance:
            data.type === CashTransactionType.ENTREE
              ? { increment: data.amount }
              : { decrement: data.amount },
        },
      });

      return created;
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "CASH_TRANSACTION",
      entityId: txRecord.id,
      details: `${data.type} ${data.amount} € (${data.category}) - ${data.note}`,
    });

    return NextResponse.json({ transaction: txRecord }, { status: 201 });
  } catch (error) {
    console.error("Erreur mouvement trésorerie:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement du mouvement." },
      { status: 400 }
    );
  }
}
