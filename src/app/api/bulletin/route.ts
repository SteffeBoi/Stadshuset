import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";

const POST_COOLDOWN_MS = 60_000;
const MAX_BODY_BYTES = 8_192;
const MAX_POST_LENGTH = 1_000;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return Response.json(
      { error: "Förfrågan är för stor." },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json(
      { error: "Ogiltigt format på inlägget." },
      { status: 415, headers: { "Cache-Control": "no-store" } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { error: "Inlägget kunde inte läsas." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof payload !== "object" || payload === null || !("body" in payload)) {
    return Response.json(
      { error: "Skriv ett inlägg innan du publicerar." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const body = payload.body;
  if (
    typeof body !== "string" ||
    body.trim().length === 0 ||
    body.trim().length > MAX_POST_LENGTH
  ) {
    return Response.json(
      { error: "Inlägget måste innehålla 1–1 000 tecken." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim();
  const secret = process.env.AUTH_SECRET;

  if (!ipAddress || !secret) {
    return Response.json(
      { error: "Anslagstavlan är tillfälligt otillgänglig." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ipHash = createHmac("sha256", secret).update(ipAddress).digest("hex");
  const now = new Date();

  const result = await prisma.$transaction(async (transaction) => {
    const allowed = await transaction.$queryRaw<{ ipHash: string }[]>`
      INSERT INTO "AnonymousPostRateLimit" ("ipHash", "nextAllowedAt")
      VALUES (${ipHash}, ${new Date(now.getTime() + POST_COOLDOWN_MS)})
      ON CONFLICT ("ipHash") DO UPDATE
      SET "nextAllowedAt" = EXCLUDED."nextAllowedAt"
      WHERE "AnonymousPostRateLimit"."nextAllowedAt" <= ${now}
      RETURNING "ipHash"
    `;

    if (allowed.length === 0) {
      const rateLimit = await transaction.anonymousPostRateLimit.findUniqueOrThrow({
        where: { ipHash },
        select: { nextAllowedAt: true },
      });
      return {
        retryAfter: Math.max(
          1,
          Math.ceil((rateLimit.nextAllowedAt.getTime() - now.getTime()) / 1_000),
        ),
      };
    }

    const post = await transaction.bulletinPost.create({
      data: { body: body.trim(), createdAt: now },
      select: { id: true, body: true, createdAt: true },
    });

    await transaction.anonymousPostRateLimit.deleteMany({
      where: {
        nextAllowedAt: {
          lt: new Date(now.getTime() - 24 * 60 * 60 * 1_000),
        },
      },
    });

    return { post };
  });

  if ("retryAfter" in result) {
    return Response.json(
      { error: `Du kan publicera igen om ${result.retryAfter} sekunder.` },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(result.retryAfter),
        },
      },
    );
  }

  return Response.json(result.post, {
    headers: { "Cache-Control": "no-store" },
  });
}
