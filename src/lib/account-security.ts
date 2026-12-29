import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;

  try {
    const url = new URL(origin);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.host === host
    );
  } catch {
    return false;
  }
}

export function getRateLimitKey(request: Request, action: string) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim();
  const secret = process.env.DATABASE_URL;
  if (!ip || !secret) return null;
  return createHmac("sha256", secret).update(`${action}:${ip}`).digest("hex");
}

export async function checkRateLimit(
  request: Request,
  action: string,
  maxAttempts: number,
  windowMs: number,
) {
  const keyHash = getRateLimitKey(request, action);
  if (!keyHash) {
    return { available: false as const, retryAfter: undefined };
  }

  const now = new Date();
  const windowStartedAt = new Date(now.getTime() - windowMs);
  const [limit] = await prisma.$queryRaw<
    { attempts: number; windowStartedAt: Date }[]
  >`
    INSERT INTO "AccountRateLimit" ("keyHash", "windowStartedAt", "attempts")
    VALUES (${keyHash}, ${now}, 1)
    ON CONFLICT ("keyHash") DO UPDATE
    SET
      "attempts" = CASE
        WHEN "AccountRateLimit"."windowStartedAt" <= ${windowStartedAt}
        THEN 1 ELSE "AccountRateLimit"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "AccountRateLimit"."windowStartedAt" <= ${windowStartedAt}
        THEN ${now} ELSE "AccountRateLimit"."windowStartedAt"
      END
    RETURNING "attempts", "windowStartedAt"
  `;

  if (limit.attempts <= maxAttempts) return { available: true as const };
  return {
    available: false as const,
    retryAfter: Math.max(
      1,
      Math.ceil(
        (limit.windowStartedAt.getTime() + windowMs - now.getTime()) / 1_000,
      ),
    ),
  };
}
