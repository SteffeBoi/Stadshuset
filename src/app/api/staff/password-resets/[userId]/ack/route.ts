import { isSameOrigin } from "@/lib/account-security";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/staff/password-resets/[userId]/ack">,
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
  const result = await prisma.$transaction(async (transaction) => {
    const resetRequest = await transaction.passwordResetRequest.findUnique({
      where: { userId },
      select: { id: true, resolvedAt: true },
    });
    if (!resetRequest || resetRequest.resolvedAt) return { count: 0 };

    const update = await transaction.passwordResetRequest.updateMany({
      where: { userId, resolvedAt: null },
      data: { resolvedAt: new Date() },
    });
    await transaction.notification.updateMany({
      where: {
        type: "PASSWORD_RESET",
        readAt: null,
        sourceKey: { startsWith: `password-reset:${resetRequest.id}:` },
      },
      data: { readAt: new Date() },
    });
    return update;
  });
  if (result.count === 0) {
    return Response.json(
      { error: "Begäran har redan hanterats." },
      { status: 409 },
    );
  }

  return Response.json({ ok: true });
}
