import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { UserRole } from "@prisma/client";

export const SESSION_COOKIE_NAME = "lw_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "light-woods-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.name === "string" &&
      typeof payload.role === "string"
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        name: payload.name,
        role: payload.role as UserRole,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function hasRole(
  userRole: UserRole | undefined | null,
  allowedRoles: UserRole[]
): boolean {
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
}

export const ROLE_PERMISSIONS = {
  manageUsers: [UserRole.ADMIN] as UserRole[],
  manageSettings: [UserRole.ADMIN] as UserRole[],
  manageCatalog: [UserRole.ADMIN, UserRole.GESTIONNAIRE] as UserRole[],
  manageStock: [UserRole.ADMIN, UserRole.GESTIONNAIRE] as UserRole[],
  manageClients: [UserRole.ADMIN, UserRole.GESTIONNAIRE] as UserRole[],
  manageSuppliers: [UserRole.ADMIN, UserRole.GESTIONNAIRE] as UserRole[],
  manageSales: [UserRole.ADMIN, UserRole.GESTIONNAIRE, UserRole.CAISSIER] as UserRole[],
  managePurchases: [UserRole.ADMIN, UserRole.GESTIONNAIRE] as UserRole[],
  manageTreasury: [UserRole.ADMIN, UserRole.GESTIONNAIRE, UserRole.CAISSIER] as UserRole[],
  viewDashboard: [
    UserRole.ADMIN,
    UserRole.GESTIONNAIRE,
    UserRole.CAISSIER,
    UserRole.LECTEUR,
  ] as UserRole[],
};
