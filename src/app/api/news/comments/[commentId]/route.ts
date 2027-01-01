import { isSameOrigin } from "@/lib/account-security";
import { canModerateComments } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/news/comments/[commentId]">,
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
  if (!body || body.length > 300) {
    return Response.json({ error: "Kommentaren måste vara 1–300 tecken." }, { status: 400 });
  }
  const { commentId } = await params;
  const comment = await prisma.newsComment.findUnique({
    where: { id: commentId },
    select: { userId: true, deletedAt: true },
  });
  if (!comment) return Response.json({ error: "Kommentaren hittades inte." }, { status: 404 });
  if (comment.deletedAt) {
    return Response.json({ error: "Kommentaren har tagits bort." }, { status: 409 });
  }
  if (comment.userId !== actor.id) {
    return Response.json({ error: "Du kan bara redigera dina egna kommentarer." }, { status: 403 });
  }
  await prisma.newsComment.update({
    where: { id: commentId },
    data: { body, editedAt: new Date() },
  });
  return Response.json({ ok: true });
}

export async function DELETE(
  request: Request,
  { params }: RouteContext<"/api/news/comments/[commentId]">,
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
    return Response.json({ error: "Du saknar behörighet att ta bort kommentaren." }, { status: 403 });
  }
  const { commentId } = await params;
  const comment = await prisma.newsComment.findUnique({
    where: { id: commentId },
    select: {
      deletedAt: true,
      _count: { select: { replies: true } },
    },
  });
  if (!comment) return Response.json({ error: "Kommentaren hittades inte." }, { status: 404 });
  if (comment.deletedAt) {
    return Response.json({ ok: true });
  }
  if (comment._count.replies > 0) {
    await prisma.newsComment.update({
      where: { id: commentId },
      data: {
        body: "[Borttagen av rättsväsendet]",
        editedAt: null,
        deletedAt: new Date(),
      },
    });
  } else {
    await prisma.newsComment.delete({ where: { id: commentId } });
  }
  return Response.json({ ok: true });
}
