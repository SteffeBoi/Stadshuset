import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (actor.role !== "CHAIRPERSON" || actor.mustChangePassword) {
    return Response.json({ error: "Endast ordföranden kan lämna posten." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Välj en efterträdare." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("successorId" in payload) ||
    typeof payload.successorId !== "string" ||
    !payload.successorId
  ) {
    return Response.json({ error: "Välj en efterträdare." }, { status: 400 });
  }
  const successorId = payload.successorId;

  const result = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT 1 FROM pg_advisory_xact_lock(1868351330::bigint)
    `;

    const currentChairperson = await transaction.user.findUnique({
      where: { id: actor.id },
      select: { role: true, mustChangePassword: true },
    });
    if (
      currentChairperson?.role !== "CHAIRPERSON" ||
      currentChairperson.mustChangePassword
    ) {
      return { error: "Endast ordföranden kan lämna posten." as const };
    }

    const successor = await transaction.user.findUnique({
      where: { id: successorId },
      select: { id: true, role: true },
    });
    if (!successor || successor.id === actor.id) {
      return { error: "Välj ett annat konto som efterträdare." as const };
    }
    if (
      ![
        "VICE_CHAIRPERSON",
        "COUNCIL_MEMBER",
        "ALTERNATE",
        "EMPLOYEE",
        "CITIZEN",
      ].includes(successor.role)
    ) {
      return { error: "Välj en giltig efterträdare." as const };
    }

    await transaction.user.update({
      where: { id: actor.id },
      data: { role: "COUNCIL_MEMBER" },
    });
    await transaction.user.update({
      where: { id: successor.id },
      data: { role: "CHAIRPERSON" },
    });
    return { ok: true as const };
  });

  if ("error" in result) {
    return Response.json({ error: result.error }, { status: 409 });
  }
  return Response.json({ redirectTo: "/min-sida" });
}
