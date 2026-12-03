import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole, ShopStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { demoStore } from "@/lib/demo-store";

const registerSchema = z.object({
  accountType: z.enum(["ACHETEUR", "VENDEUR"]),
  name: z.string().min(2, "Nom complet requis"),
  email: z.string().email("Adresse e-mail invalide"),
  password: z.string().min(6, "Mot de passe de 6 caractères minimum"),
  // Champs boutique pour VENDEUR
  tradeName: z.string().optional(),
  legalName: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  deliveryZones: z.string().optional(),
  verificationInfo: z.string().optional(),
  description: z.string().optional(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Formulaire invalide" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.toLowerCase().trim();

    if (data.accountType === "VENDEUR") {
      if (!data.tradeName || !data.legalName || !data.phone || !data.city) {
        return NextResponse.json(
          { error: "Veuillez renseigner le nom commercial, la raison sociale, le téléphone et la ville." },
          { status: 400 }
        );
      }
    }

    const role = data.accountType === "VENDEUR" ? UserRole.VENDEUR : UserRole.ACHETEUR;
    const passwordHash = await hashPassword(data.password);

    let created: { id: string; name: string; email: string; role: UserRole };
    let dbAvailable = true;

    try {
      created = await prisma.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({ where: { email } });
        if (existing) {
          throw new Error("Un compte existe déjà avec cette adresse e-mail.");
        }

        const user = await tx.user.create({
          data: {
            name: data.name.trim(),
            email,
            passwordHash,
            role,
          },
        });

        if (role === UserRole.VENDEUR) {
          const baseSlug = slugify(data.tradeName || data.name);
          const slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
          await tx.sellerShop.create({
            data: {
              ownerId: user.id,
              slug,
              tradeName: data.tradeName!.trim(),
              legalName: data.legalName!.trim(),
              phone: data.phone!.trim(),
              email,
              address: data.address?.trim() || "",
              city: data.city!.trim(),
              country: data.country?.trim() || "RDC",
              deliveryZones: data.deliveryZones?.trim() || data.city!.trim(),
              contactPerson: data.name.trim(),
              verificationInfo: data.verificationInfo?.trim() || null,
              description: data.description?.trim() || null,
              status: ShopStatus.EN_ATTENTE,
            },
          });
        }

        return user;
      });
    } catch (dbErr) {
      const msg = dbErr instanceof Error ? dbErr.message : "";
      if (msg.includes("Un compte existe déjà")) {
        throw dbErr;
      }
      // PostgreSQL hors ligne : création d'une session locale + boutique dédiée en mémoire
      dbAvailable = false;
      const demoUserId = `demo-${Date.now()}`;
      created = {
        id: demoUserId,
        name: data.name.trim(),
        email,
        role,
      };
      if (role === UserRole.VENDEUR) {
        const baseSlug = slugify(data.tradeName || data.name);
        const shopId = `shop-${Date.now()}`;
        demoStore.shopsByOwner.set(demoUserId, {
          id: shopId,
          ownerId: demoUserId,
          slug: `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`,
          tradeName: data.tradeName!.trim(),
          legalName: data.legalName!.trim(),
          logoUrl: "/images/logo-light-woods.jpg",
          coverImageUrl: "/images/hero-charpente.jpg",
          description: data.description?.trim() || null,
          phone: data.phone!.trim(),
          email,
          address: data.address?.trim() || "",
          city: data.city!.trim(),
          country: data.country?.trim() || "RDC",
          deliveryZones: data.deliveryZones?.trim() || data.city!.trim(),
          contactPerson: data.name.trim(),
          verificationInfo: data.verificationInfo?.trim() || "En attente de vérification",
          status: "EN_ATTENTE",
          createdAt: new Date().toISOString(),
        });
        demoStore.listingsByShop.set(shopId, []);
      }
    }

    if (dbAvailable) {
      await logAudit({
        userId: created.id,
        action: "REGISTER",
        entityType: role === UserRole.VENDEUR ? "SELLER_SHOP" : "USER",
        entityId: created.id,
        details: `Inscription ${role} : ${created.email}`,
      });
    }

    const token = await createSessionToken({
      userId: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
    });

    const response = NextResponse.json(
      {
        user: { id: created.id, name: created.name, email: created.email, role: created.role },
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Erreur inscription:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible de créer le compte (vérifiez la connexion PostgreSQL).",
      },
      { status: 400 }
    );
  }
}
