import { randomBytes } from "node:crypto";
import { hashPassword } from "@/lib/password.mjs";
import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/staff/password-resets/[userId]">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return Response.json({ error: "Logga in först." }, { status: 401 });
  }
  if (!currentUser.isAdmin || currentUser.mustChangePassword) {
    return Response.json({ error: "Du saknar behörighet." }, { status: 403 });
  }

  const { userId } = await params;
  const temporaryPassword = randomBytes(18).toString("base64url");
  const passwordHash = await hashPassword(temporaryPassword);
  const processed = await prisma.$transaction(async (transaction) => {
    const resetRequest = await transaction.passwordResetRequest.findUnique({
      where: { userId },
      select: { id: true, resolvedAt: true },
    });
    if (!resetRequest || resetRequest.resolvedAt) return false;

    await transaction.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: true },
    });
    await transaction.loginSession.deleteMany({ where: { userId } });
    return true;
  });
  if (!processed) {
    return Response.json(
      { error: "Begäran finns inte längre i kön." },
      { status: 404 },
    );
  }

  return Response.json({ temporaryPassword });
}
