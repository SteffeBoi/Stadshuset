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
  if (actor.role !== "GOD" || actor.mustChangePassword) {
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
      { error: "Du kan inte ta bort ditt eget Gud-konto." },
      { status: 409 },
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!target) {
    return Response.json({ error: "Kontot hittades inte." }, { status: 404 });
  }
  if (target.role === "GOD") {
    return Response.json(
      { error: "Det enda Gud-kontot kan inte tas bort." },
      { status: 409 },
    );
  }

  await prisma.user.delete({ where: { id: userId } });
  return Response.json({ ok: true, redirectTo: "/min-sida/anstallda" });
}
