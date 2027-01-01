import { isSameOrigin } from "@/lib/account-security";
import { canModerateComments } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/staff/[userId]/comment-block">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }
  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  const currentActor = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { role: true, isAdmin: true, mustChangePassword: true },
  });
  if (
    !currentActor ||
    currentActor.mustChangePassword ||
    !canModerateComments(currentActor.role, currentActor.isAdmin)
  ) {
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
    !("blocked" in payload) ||
    typeof payload.blocked !== "boolean"
  ) {
    return Response.json({ error: "Ogiltig inställning." }, { status: 400 });
  }
  const { userId } = await params;
  if (!(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) {
    return Response.json({ error: "Användaren hittades inte." }, { status: 404 });
  }
  await prisma.user.update({
    where: { id: userId },
    data: { commentBlocked: payload.blocked },
  });
  return Response.json({ blocked: payload.blocked });
}
