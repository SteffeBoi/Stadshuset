import { createHash, randomBytes } from "node:crypto";
import type { UserRole } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "stadshuset_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1_000;

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  isAdmin: true,
  mustChangePassword: true,
  commentBlocked: true,
} as const;

export type CurrentUser = {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  isAdmin: boolean;
  mustChangePassword: boolean;
  commentBlocked: boolean;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.loginSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: { select: userSelect },
    },
  });

  if (!session) return null;
  if (session.expiresAt <= new Date()) {
    await prisma.loginSession.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
    return null;
  }

  return session.user;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.loginSession.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt,
    },
  });

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.loginSession.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }
  cookieStore.delete(COOKIE_NAME);
}
