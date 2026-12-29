import { hashPassword, verifyPassword } from "@/lib/password.mjs";
import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const MIN_PASSWORD_LENGTH = 6;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Logga in först." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Formuläret kunde inte läsas." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("currentPassword" in payload) ||
    !("newPassword" in payload) ||
    !("confirmPassword" in payload) ||
    typeof payload.currentPassword !== "string" ||
    typeof payload.newPassword !== "string" ||
    typeof payload.confirmPassword !== "string"
  ) {
    return Response.json({ error: "Fyll i alla lösenordsfält." }, { status: 400 });
  }

  if (
    payload.newPassword.length < MIN_PASSWORD_LENGTH ||
    payload.newPassword.length > 128
  ) {
    return Response.json(
      { error: "Det nya lösenordet måste vara 6–128 tecken." },
      { status: 400 },
    );
  }
  if (payload.newPassword !== payload.confirmPassword) {
    return Response.json({ error: "Lösenorden matchar inte." }, { status: 400 });
  }

  const storedPassword = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (
    !storedPassword.passwordHash ||
    !(await verifyPassword(payload.currentPassword, storedPassword.passwordHash))
  ) {
    return Response.json({ error: "Nuvarande lösenord stämmer inte." }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(payload.newPassword),
      mustChangePassword: false,
    },
  });

  return Response.json({ redirectTo: "/min-sida" });
}
