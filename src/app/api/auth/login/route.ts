import { randomBytes } from "node:crypto";
import { checkRateLimit, isSameOrigin } from "@/lib/account-security";
import { hashPassword } from "@/lib/password.mjs";
import { verifyPassword } from "@/lib/password.mjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";

const WINDOW_MS = 15 * 60 * 1_000;
const MAX_ATTEMPTS = 10;
const dummyHashPromise = hashPassword(randomBytes(24).toString("base64url"));

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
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
    !("password" in payload) ||
    typeof payload.username !== "string" ||
    typeof payload.password !== "string"
  ) {
    return Response.json({ error: "Fyll i användarnamn och lösenord." }, { status: 400 });
  }

  const username = payload.username.trim().toLowerCase();
  if (payload.password.length > 128) {
    return Response.json(
      { error: "Fel användarnamn eller lösenord." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(
    request,
    `login:${username}`,
    MAX_ATTEMPTS,
    WINDOW_MS,
  );
  if (!limit.available) {
    return Response.json(
      {
        error: limit.retryAfter
          ? `För många försök. Vänta ${limit.retryAfter} sekunder och försök igen.`
          : "Inloggningen är tillfälligt otillgänglig.",
      },
      {
        status: limit.retryAfter ? 429 : 503,
        ...(limit.retryAfter
          ? { headers: { "Retry-After": String(limit.retryAfter) } }
          : {}),
      },
    );
  }

  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, passwordHash: true, mustChangePassword: true },
  });
  const dummyHash = await dummyHashPromise;
  const validPassword = await verifyPassword(
    payload.password,
    user?.passwordHash ?? dummyHash,
  );
  if (!user || !user.passwordHash || !validPassword) {
    return Response.json(
      { error: "Fel användarnamn eller lösenord." },
      { status: 401 },
    );
  }

  await createSession(user.id);
  return Response.json({
    redirectTo: user.mustChangePassword
      ? "/byt-losenord"
      : "/min-sida",
  });
}
