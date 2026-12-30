import { isSameOrigin } from "@/lib/account-security";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  request: Request,
  { params }: RouteContext<"/api/staff/[userId]">,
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
    return Response.json({ error: "Bekräftelsen kunde inte läsas." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("confirmed" in payload) ||
    payload.confirmed !== true
  ) {
    return Response.json({ error: "Bekräfta att kontot ska tas bort." }, { status: 400 });
  }

  const { userId } = await params;
  if (userId === actor.id) {
    return Response.json(
      { error: "Du kan inte ta bort ditt eget konto." },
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
      select: { isAdmin: true },
    });
    if (!target) return { error: "Kontot hittades inte." as const, status: 404 };
    if (target.isAdmin) {
      return {
        error: "Ta bort administratörsbehörigheten innan kontot tas bort." as const,
        status: 409,
      };
    }

    await transaction.user.delete({ where: { id: userId } });
    return { ok: true as const };
  });
  if ("error" in outcome) {
    return Response.json({ error: outcome.error }, { status: outcome.status });
  }
  return Response.json({ ok: true, redirectTo: "/min-sida/anstallda" });
}
