import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { canReviewApplications } from "@/lib/roles";
import { notifyApplicationComment } from "@/lib/notifications";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/applications/[applicationId]/comments">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }
  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Kommentaren kunde inte läsas." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("body" in payload) ||
    typeof payload.body !== "string"
  ) {
    return Response.json({ error: "Kommentaren får inte vara tom." }, { status: 400 });
  }
  const body = payload.body.trim();
  if (!body) return Response.json({ error: "Kommentaren får inte vara tom." }, { status: 400 });

  const { applicationId } = await params;
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { userId: true },
  });
  if (!application) {
    return Response.json({ error: "Ansökan hittades inte." }, { status: 404 });
  }
  const canManage = canReviewApplications(actor.role, actor.isAdmin);
  if (application.userId !== actor.id && !canManage) {
    return Response.json({ error: "Du saknar behörighet." }, { status: 403 });
  }
  const isInternal =
    canManage &&
    "isInternal" in payload &&
    typeof payload.isInternal === "boolean"
      ? payload.isInternal
      : false;

  await prisma.$transaction(async (transaction) => {
    await transaction.applicationComment.create({
      data: {
        applicationId,
        userId: actor.id,
        body,
        isInternal,
      },
    });
    if (canManage && !isInternal) {
      await notifyApplicationComment(
        transaction,
        application.userId,
        applicationId,
        `application-comment:${applicationId}:${actor.id}:${Date.now()}`,
      );
    }
  });

  return Response.json({ ok: true }, { status: 201 });
}
