import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hasRole, hashPassword, ROLE_PERMISSIONS } from "@/lib/auth";
import { CashAccountType, UserRole } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { DEMO_WAREHOUSES, DEMO_TREASURY } from "@/lib/demo-data";

const actionSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("USER"),
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.nativeEnum(UserRole),
  }),
  z.object({
    entity: z.literal("WAREHOUSE"),
    name: z.string().min(2),
    location: z.string().optional(),
    description: z.string().optional(),
  }),
  z.object({
    entity: z.literal("CASH_ACCOUNT"),
    name: z.string().min(2),
    type: z.nativeEnum(CashAccountType),
    balance: z.number().default(0),
  }),
]);

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  try {
    const [users, warehouses, cashAccounts, auditLogs] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.warehouse.findMany({ orderBy: { name: "asc" } }),
      prisma.cashAccount.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.auditLog.findMany({
        take: 60,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    return NextResponse.json({
      users,
      warehouses,
      cashAccounts: cashAccounts.map((a) => ({ ...a, balance: Number(a.balance) })),
      auditLogs,
    });
  } catch {
    return NextResponse.json({
      users: [
        { id: "demo-admin", name: "Light", email: "admin@lightwoods.cd", role: "ADMIN", isActive: true },
        { id: "demo-gestion", name: "Grace Kabila", email: "gestion@lightwoods.cd", role: "GESTIONNAIRE", isActive: true },
        { id: "demo-caisse", name: "Dieudonné Mbuyi", email: "caisse@lightwoods.cd", role: "CAISSIER", isActive: true },
        { id: "demo-lecteur", name: "Clarisse Nsimba", email: "lecteur@lightwoods.cd", role: "LECTEUR", isActive: true },
      ],
      warehouses: DEMO_WAREHOUSES,
      cashAccounts: DEMO_TREASURY.accounts,
      auditLogs: [
        {
          id: "log-1",
          action: "LOGIN",
          entityType: "USER",
          details: "Connexion de Light (admin@lightwoods.cd)",
          createdAt: new Date().toISOString(),
          user: { name: "Light" },
        },
      ],
    });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !hasRole(session.role, ROLE_PERMISSIONS.manageSettings)) {
    return NextResponse.json(
      { error: "Réservé à l'administrateur." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.entity === "USER") {
      const passwordHash = await hashPassword(data.password);
      const user = await prisma.user.create({
        data: {
          name: data.name.trim(),
          email: data.email.toLowerCase().trim(),
          passwordHash,
          role: data.role,
        },
        select: { id: true, name: true, email: true, role: true },
      });
      await logAudit({
        userId: session.userId,
        action: "CREATE",
        entityType: "USER",
        entityId: user.id,
        details: `Création utilisateur ${user.email} (${user.role})`,
      });
      return NextResponse.json({ user }, { status: 201 });
    }

    if (data.entity === "WAREHOUSE") {
      const warehouse = await prisma.warehouse.create({
        data: {
          name: data.name.trim(),
          location: data.location?.trim() || null,
          description: data.description?.trim() || null,
        },
      });
      await logAudit({
        userId: session.userId,
        action: "CREATE",
        entityType: "WAREHOUSE",
        entityId: warehouse.id,
        details: `Création dépôt ${warehouse.name}`,
      });
      return NextResponse.json({ warehouse }, { status: 201 });
    }

    const account = await prisma.cashAccount.create({
      data: {
        name: data.name.trim(),
        type: data.type,
        balance: data.balance,
      },
    });
    await logAudit({
      userId: session.userId,
      action: "CREATE",
      entityType: "CASH_ACCOUNT",
      entityId: account.id,
      details: `Création compte ${account.name} (${account.type})`,
    });
    return NextResponse.json({ account }, { status: 201 });
  } catch (error) {
    console.error("Erreur paramètres:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement (valeur peut-être déjà existante)." },
      { status: 400 }
    );
  }
}
