import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma, isDatabaseReachable } from "@/lib/prisma";
import {
  verifyPassword,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email("Adresse e-mail invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

const DEMO_USERS: Record<
  string,
  { id: string; name: string; email: string; role: UserRole }
> = {
  "admin@lightwoods.cd": {
    id: "demo-admin",
    name: "Light",
    email: "admin@lightwoods.cd",
    role: UserRole.ADMIN,
  },
  "gestion@lightwoods.cd": {
    id: "demo-gestion",
    name: "Grace Kabila",
    email: "gestion@lightwoods.cd",
    role: UserRole.GESTIONNAIRE,
  },
  "caisse@lightwoods.cd": {
    id: "demo-caisse",
    name: "Dieudonné Mbuyi",
    email: "caisse@lightwoods.cd",
    role: UserRole.CAISSIER,
  },
  "lecteur@lightwoods.cd": {
    id: "demo-lecteur",
    name: "Clarisse Nsimba",
    email: "lecteur@lightwoods.cd",
    role: UserRole.LECTEUR,
  },
  "vendeur@equateur-bois.cd": {
    id: "demo-vendeur-1",
    name: "Bienvenu Bokolo",
    email: "vendeur@equateur-bois.cd",
    role: UserRole.VENDEUR,
  },
  "acheteur@lightwoods.cd": {
    id: "demo-acheteur",
    name: "Jean-Pierre Kasongo",
    email: "acheteur@lightwoods.cd",
    role: UserRole.ACHETEUR,
  },
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const password = parsed.data.password;

    let authenticatedUser: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
    } | null = null;
    let dbAvailable = true;

    try {
      if (!(await isDatabaseReachable())) {
        throw new Error("DB_OFFLINE");
      }
      const user = await prisma.user.findUnique({ where: { email } });
      if (user && user.isActive) {
        const valid = await verifyPassword(password, user.passwordHash);
        if (valid) {
          authenticatedUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          };
        }
      }
    } catch {
      // PostgreSQL hors ligne : bascule automatique sur les comptes de démonstration
      dbAvailable = false;
      const demo = DEMO_USERS[email];
      if (demo && password === "LightWoods2026!") {
        authenticatedUser = demo;
      }
    }

    if (!authenticatedUser) {
      return NextResponse.json(
        { error: "Identifiants incorrects ou compte désactivé." },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: authenticatedUser.id,
      email: authenticatedUser.email,
      name: authenticatedUser.name,
      role: authenticatedUser.role,
    });

    if (dbAvailable) {
      await logAudit({
        userId: authenticatedUser.id,
        action: "LOGIN",
        entityType: "USER",
        entityId: authenticatedUser.id,
        details: `Connexion de ${authenticatedUser.email}`,
      });
    }

    const response = NextResponse.json({
      user: authenticatedUser,
      demoMode: !dbAvailable,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Erreur login:", error);
    return NextResponse.json(
      { error: "Erreur serveur lors de la connexion." },
      { status: 500 }
    );
  }
}
