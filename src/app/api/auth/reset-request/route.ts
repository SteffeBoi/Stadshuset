import { randomUUID } from "node:crypto";
import { checkRateLimit, isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const limit = await checkRateLimit(
    request,
    "password-reset",
    5,
    60 * 60 * 1_000,
  );
  if (!limit.available) {
    return Response.json(
      {
        error: limit.retryAfter
          ? `För många försök. Vänta ${limit.retryAfter} sekunder.`
          : "Begäran kunde inte tas emot just nu.",
      },
      {
        status: limit.retryAfter ? 429 : 503,
        ...(limit.retryAfter
          ? { headers: { "Retry-After": String(limit.retryAfter) } }
          : {}),
      },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Formuläret kunde inte läsas." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("username" in payload) ||
    typeof payload.username !== "string"
  ) {
    return Response.json({ error: "Ange användarnamnet." }, { status: 400 });
  }

  const username = payload.username.trim().toLowerCase();
  if (username.length > 24) {
    return Response.json({
      message: "Kontakta Carl så hjälper han dig att få ett nytt lösenord.",
    });
  }

  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });
  if (user) {
    const now = new Date();
    await prisma.$executeRaw`
      INSERT INTO "PasswordResetRequest" ("id", "userId", "requestedAt", "resolvedAt")
      VALUES (${randomUUID()}, ${user.id}, ${now}, NULL)
      ON CONFLICT ("userId") DO UPDATE
      SET "requestedAt" = EXCLUDED."requestedAt", "resolvedAt" = NULL
      WHERE "PasswordResetRequest"."resolvedAt" IS NOT NULL
    `;
  }

  return Response.json({
    message: "Kontakta Carl så hjälper han dig att få ett nytt lösenord.",
  });
}
