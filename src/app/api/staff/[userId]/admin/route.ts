import { isSameOrigin } from "@/lib/account-security";
import { notifyAdminsOfPasswordReset } from "@/lib/notifications";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/staff/[userId]/admin">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (!actor.isAdmin || actor.mustChangePassword) {
    return Response.json({ error: "Du saknar behörighet." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Inställningen kunde inte läsas." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("isAdmin" in payload) ||
    typeof payload.isAdmin !== "boolean"
  ) {
    return Response.json({ error: "Välj om kontot ska vara administratör." }, { status: 400 });
  }
  const requestedIsAdmin = payload.isAdmin;

  const { userId } = await params;
  if (userId === actor.id) {
    return Response.json(
      { error: "Du kan inte ändra din egen administratörsinställning." },
      { status: 409 },
    );
  }

  const outcome = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT 1 FROM pg_advisory_xact_lock(1868351330::bigint)
    `;

    const currentActor = await transaction.user.findUnique({
      where: { id: actor.id },
      select: { isAdmin: true, mustChangePassword: true },
    });
    if (!currentActor?.isAdmin || currentActor.mustChangePassword) {
      return { error: "Du saknar behörighet." as const, status: 403 };
    }

    const target = await transaction.user.findUnique({
      where: { id: userId },
      select: { id: true, isAdmin: true },
    });
    if (!target) return { error: "Kontot hittades inte." as const, status: 404 };

    if (target.isAdmin && !requestedIsAdmin) {
      const adminCount = await transaction.user.count({ where: { isAdmin: true } });
      if (adminCount <= 1) {
        return {
          error: "Det måste finnas minst en administratör." as const,
          status: 409,
        };
      }
    }

    await transaction.user.update({
      where: { id: target.id },
      data: { isAdmin: requestedIsAdmin },
    });
    if (requestedIsAdmin && !target.isAdmin) {
      const pendingRequests = await transaction.passwordResetRequest.findMany({
        where: { resolvedAt: null },
        select: {
          id: true,
          requestedAt: true,
          user: { select: { username: true, displayName: true } },
        },
      });
      for (const resetRequest of pendingRequests) {
        await notifyAdminsOfPasswordReset(transaction, resetRequest);
      }
    } else if (!requestedIsAdmin && target.isAdmin) {
      await transaction.notification.updateMany({
        where: { userId: target.id, type: "PASSWORD_RESET", readAt: null },
        data: { readAt: new Date() },
      });
    }
    return { ok: true as const };
  });

  if ("error" in outcome) {
    return Response.json({ error: outcome.error }, { status: outcome.status });
  }
  return Response.json({ ok: true });
}
