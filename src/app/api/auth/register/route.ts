import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/password.mjs";
import { checkRateLimit, isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_.-]{2,23}$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const limit = await checkRateLimit(request, "register", 5, 60 * 60 * 1_000);
  if (!limit.available) {
    return Response.json(
      {
        error: limit.retryAfter
          ? `För många registreringsförsök. Försök igen om ${limit.retryAfter} sekunder.`
          : "Registreringen är tillfälligt otillgänglig.",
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
    !("password" in payload) ||
    !("confirmPassword" in payload) ||
    typeof payload.username !== "string" ||
    typeof payload.password !== "string" ||
    typeof payload.confirmPassword !== "string"
  ) {
    return Response.json({ error: "Fyll i alla fält." }, { status: 400 });
  }

  const username = payload.username.trim().toLowerCase();
  const password = payload.password;
  if (!USERNAME_PATTERN.test(username)) {
    return Response.json(
      { error: "Användarnamnet måste vara 3–24 tecken: a–z, 0–9, punkt, bindestreck eller understreck." },
      { status: 400 },
    );
  }
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return Response.json(
      { error: "Lösenordet måste vara 6–128 tecken." },
      { status: 400 },
    );
  }
  if (password !== payload.confirmPassword) {
    return Response.json({ error: "Lösenorden matchar inte." }, { status: 400 });
  }

  try {
    const user = await prisma.user.create({
      data: {
        username,
        displayName: username,
        displayNameKey: username,
        passwordHash: await hashPassword(password),
        role: "COMMONER",
      },
      select: { id: true },
    });

    await createSession(user.id);
    return NextResponse.json({ redirectTo: "/min-sida" }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return Response.json(
        { error: "Det användarnamnet är redan upptaget." },
        { status: 409 },
      );
    }
    throw error;
  }
}
