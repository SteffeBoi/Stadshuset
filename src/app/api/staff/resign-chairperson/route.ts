import { isSameOrigin } from "@/lib/account-security";
import { canActAsChairperson } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (!canActAsChairperson(actor.role, actor.isAdmin) || actor.mustChangePassword) {
    return Response.json(
      { error: "Du saknar behörighet att överlämna ordförandeposten." },
      { status: 403 },
    );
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
      select: { role: true, isAdmin: true, mustChangePassword: true },
    });
    if (
      !currentChairperson ||
      !canActAsChairperson(currentChairperson.role, currentChairperson.isAdmin) ||
      currentChairperson.mustChangePassword
    ) {
      return {
        error: "Du saknar behörighet att överlämna ordförandeposten." as const,
      };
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

    if (currentChairperson.role === "CHAIRPERSON") {
      await transaction.user.update({
        where: { id: actor.id },
        data: { role: "COUNCIL_MEMBER" },
      });
    }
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
