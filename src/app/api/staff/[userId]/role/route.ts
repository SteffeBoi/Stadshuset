import { UserRole } from "@prisma/client";
import { isSameOrigin } from "@/lib/account-security";
import { canAssignRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { notifyRoleChange } from "@/lib/notifications";
import { roleOrder } from "@/lib/roles";

const validRoles = Object.values(UserRole);

function isUserRole(value: string): value is UserRole {
  return validRoles.some((role) => role === value);
}

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/staff/[userId]/role">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (actor.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }

  const { userId } = await params;
  if (actor.id === userId) {
    return Response.json(
      { error: "Du kan inte ändra din egen rank här." },
      { status: 403 },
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
    !("role" in payload) ||
    typeof payload.role !== "string" ||
    !isUserRole(payload.role)
  ) {
    return Response.json({ error: "Välj en giltig rank." }, { status: 400 });
  }

  const newRole = payload.role;
  if (
    actor.isAdmin &&
    newRole === "CHAIRPERSON" &&
    (!("confirmed" in payload) || payload.confirmed !== true)
  ) {
    return Response.json(
      { error: "Bekräfta först att den nya ordföranden ska utses." },
      { status: 400 },
    );
  }

  const outcome = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT 1 FROM pg_advisory_xact_lock(1868351330::bigint)
    `;

    const currentActor = await transaction.user.findUnique({
      where: { id: actor.id },
      select: { role: true, isAdmin: true, mustChangePassword: true },
    });
    if (!currentActor || currentActor.mustChangePassword) {
      return { error: "Du saknar behörighet." as const, status: 403 };
    }

    const target = await transaction.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isAdmin: true },
    });
    if (!target) return { error: "Kontot hittades inte." as const, status: 404 };
    if (
      !canAssignRole(
        currentActor.role,
        currentActor.isAdmin,
        target.role,
        target.isAdmin,
        newRole,
      )
    ) {
      return {
        error: "Du saknar behörighet för den ändringen." as const,
        status: 403,
      };
    }

    if (newRole === "VICE_CHAIRPERSON" && target.role !== "VICE_CHAIRPERSON") {
      const viceMayors = await transaction.user.count({
        where: { role: "VICE_CHAIRPERSON" },
      });
      if (viceMayors >= 5) {
        return {
          error: "Det finns redan fem vice ordförande. Demotera en först.",
          status: 409,
        };
      }
    }

    if (newRole === "CHAIRPERSON") {
      const currentMayor = await transaction.user.findFirst({
        where: { role: "CHAIRPERSON" },
        select: { id: true },
      });
      if (currentMayor && currentMayor.id !== userId) {
        await transaction.user.update({
          where: { id: currentMayor.id },
          data: { role: "COUNCIL_MEMBER" },
        });
        await notifyRoleChange(
          transaction,
          currentMayor.id,
          "COUNCIL_MEMBER",
          "DEMOTION",
          `role-demotion:${currentMayor.id}:CHAIRPERSON:COUNCIL_MEMBER:${Date.now()}`,
        );
      }
    }

    await transaction.user.update({
      where: { id: userId },
      data: { role: newRole },
    });
    const oldRank = roleOrder.indexOf(target.role);
    const newRank = roleOrder.indexOf(newRole);
    if (oldRank !== newRank) {
      await notifyRoleChange(
        transaction,
        target.id,
        newRole,
        newRank < oldRank ? "PROMOTION" : "DEMOTION",
        `role-change:${target.id}:${target.role}:${newRole}:${Date.now()}`,
      );
    }
    return { ok: true as const };
  });

  if ("error" in outcome) {
    return Response.json({ error: outcome.error }, { status: outcome.status });
  }

  return Response.json({ ok: true });
}
