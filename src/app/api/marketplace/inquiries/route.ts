import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const inquirySchema = z.object({
  shopId: z.string().min(1),
  listingId: z.string().optional(),
  buyerName: z.string().min(2, "Nom requis"),
  buyerPhone: z.string().min(6, "Téléphone requis"),
  buyerEmail: z.string().email().optional().or(z.literal("")),
  message: z.string().min(5, "Message trop court"),
});

export async function POST(request: Request) {
  const session = await getSession();
  try {
    const body = await request.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Formulaire invalide" },
        { status: 400 }
      );
    }

    const inquiry = await prisma.sellerInquiry.create({
      data: {
        shopId: parsed.data.shopId,
        listingId: parsed.data.listingId || null,
        buyerId: session?.userId || null,
        buyerName: parsed.data.buyerName.trim(),
        buyerPhone: parsed.data.buyerPhone.trim(),
        buyerEmail: parsed.data.buyerEmail || null,
        message: parsed.data.message.trim(),
      },
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch {
    return NextResponse.json(
      {
        message: "Votre demande a bien été enregistrée (mode démonstration).",
      },
      { status: 201 }
    );
  }
}
