import { prisma } from "@/lib/prisma";

export async function logAudit(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details?: string | Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        details:
          typeof params.details === "string"
            ? params.details
            : params.details
              ? JSON.stringify(params.details)
              : null,
      },
    });
  } catch (error) {
    console.error("Erreur journalisation audit:", error);
  }
}
