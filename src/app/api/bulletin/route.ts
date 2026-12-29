import { createHmac, randomInt } from "node:crypto";
import { BulletinColor } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const POST_COOLDOWN_MS = 60_000;
const MAX_BODY_BYTES = 8_192;
const MAX_POST_LENGTH = 200;
const BOARD_SIZE = 30;
const COLORS = Object.values(BulletinColor);
const PLACEMENTS = ["manual", "random"] as const;

function isBulletinColor(value: unknown): value is BulletinColor {
  return COLORS.some((color) => color === value);
}

function isPlacement(value: unknown): value is (typeof PLACEMENTS)[number] {
  return PLACEMENTS.some((placement) => placement === value);
}

export async function POST(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return Response.json(
      { error: "Ogiltigt format på inlägget." },
      { status: 415, headers: { "Cache-Control": "no-store" } },
    );
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return Response.json(
      { error: "Inlägget kunde inte läsas." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return Response.json(
          { error: "Förfrågan är för stor." },
          { status: 413, headers: { "Cache-Control": "no-store" } },
        );
      }
      chunks.push(value);
    }
  } catch {
    return Response.json(
      { error: "Inlägget kunde inte läsas." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return Response.json(
      { error: "Inlägget kunde inte läsas." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("body" in payload) ||
    !("color" in payload) ||
    !("placement" in payload)
  ) {
    return Response.json(
      { error: "Inlägget saknar text, färg eller placering." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { body, color, placement } = payload;
  if (
    typeof body !== "string" ||
    body.trim().length === 0 ||
    body.trim().length > MAX_POST_LENGTH
  ) {
    return Response.json(
      { error: "Inlägget måste innehålla 1–200 tecken." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isBulletinColor(color) || !isPlacement(placement)) {
    return Response.json(
      { error: "Välj en giltig färg och placering." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  let requestedPosition: number | undefined;
  if (placement === "manual") {
    if (
      !("position" in payload) ||
      typeof payload.position !== "number" ||
      !Number.isInteger(payload.position) ||
      payload.position < 0 ||
      payload.position >= BOARD_SIZE
    ) {
      return Response.json(
        { error: "Välj en giltig plats på anslagstavlan." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    requestedPosition = payload.position;
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim();
  const secret = process.env.DATABASE_URL;

  if (!ipAddress || !secret) {
    return Response.json(
      { error: "Anslagstavlan är tillfälligt otillgänglig." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ipHash = createHmac("sha256", secret).update(ipAddress).digest("hex");
  const now = new Date();

  const result = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(1868351330::bigint)`;

    const activePosts = await transaction.bulletinPost.findMany({
      where: { position: { not: null } },
      select: { position: true },
    });
    const occupiedPositions = new Set(
      activePosts.flatMap((post) =>
        post.position === null ? [] : [post.position],
      ),
    );
    const isFull = occupiedPositions.size === BOARD_SIZE;
    let position: number;

    if (requestedPosition !== undefined) {
      position = requestedPosition;
      if (occupiedPositions.has(position) && !isFull) {
        return { error: "Välj en ledig plats på anslagstavlan." as const };
      }
    } else {
      const freePositions = Array.from(
        { length: BOARD_SIZE },
        (_, index) => index,
      ).filter((index) => !occupiedPositions.has(index));
      position =
        freePositions.length > 0
          ? freePositions[randomInt(freePositions.length)]
          : randomInt(BOARD_SIZE);
    }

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

    if (isFull) {
      await transaction.bulletinPost.updateMany({
        where: { position },
        data: { position: null },
      });
    }

    const post = await transaction.bulletinPost.create({
      data: {
        body: body.trim(),
        color,
        position,
        createdAt: now,
      },
      select: {
        id: true,
        body: true,
        color: true,
        position: true,
        createdAt: true,
      },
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

  if ("error" in result) {
    return Response.json(
      { error: result.error },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }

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
