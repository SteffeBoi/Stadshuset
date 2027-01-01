import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canReviewApplications } from "@/lib/roles";
import { notifyApplicationStatus } from "@/lib/notifications";

const statuses = ["SUBMITTED", "NEEDS_INFO", "APPROVED", "REJECTED"] as const;
const labels = {
  SUBMITTED: "Inskickad",
  NEEDS_INFO: "Mer info behövs",
  APPROVED: "Beviljad",
  REJECTED: "Nekad",
} as const;

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/applications/[applicationId]/status">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }
  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (!canReviewApplications(actor.role, actor.isAdmin)) {
    return Response.json({ error: "Du saknar behörighet." }, { status: 403 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Statusen kunde inte läsas." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("status" in payload) ||
    typeof payload.status !== "string" ||
    !statuses.includes(payload.status as (typeof statuses)[number])
  ) {
    return Response.json({ error: "Välj en giltig status." }, { status: 400 });
  }
  const status = payload.status as (typeof statuses)[number];
  const { applicationId } = await params;
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { userId: true, status: true },
  });
  if (!application) {
    return Response.json({ error: "Ansökan hittades inte." }, { status: 404 });
  }
  if (application.status === status) {
    return Response.json({ ok: true });
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.application.update({
      where: { id: applicationId },
      data: { status },
    });
    await notifyApplicationStatus(
      transaction,
      application.userId,
      applicationId,
      labels[status],
      `application-status:${applicationId}:${status}:${Date.now()}`,
    );
  });

  return Response.json({ ok: true });
}
