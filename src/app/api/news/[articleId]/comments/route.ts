import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const MAX_COMMENT_LENGTH = 2000;

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/news/[articleId]/comments">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }
  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (actor.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }
  const currentActor = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { commentBlocked: true, mustChangePassword: true },
  });
  if (!currentActor || currentActor.mustChangePassword) {
    return Response.json({ error: "Kontot kan inte kommentera." }, { status: 403 });
  }
  if (currentActor.commentBlocked) {
    return Response.json({ error: "Du är avstängd från att kommentera." }, { status: 403 });
  }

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
  if (!body || body.length > MAX_COMMENT_LENGTH) {
    return Response.json(
      { error: "Kommentaren måste vara 1–2000 tecken." },
      { status: 400 },
    );
  }
  const parentId =
    "parentId" in payload && typeof payload.parentId === "string"
      ? payload.parentId
      : null;
  const { articleId } = await params;

  if (!(await prisma.newsArticle.findUnique({ where: { id: articleId }, select: { id: true } }))) {
    return Response.json({ error: "Artikeln hittades inte." }, { status: 404 });
  }
  if (parentId) {
    const parent = await prisma.newsComment.findFirst({
      where: { id: parentId, articleId, parentId: null },
      select: { id: true },
    });
    if (!parent) {
      return Response.json({ error: "Kommentaren kan inte besvaras." }, { status: 400 });
    }
  }

  await prisma.newsComment.create({
    data: { articleId, userId: actor.id, parentId, body },
  });
  return Response.json({ ok: true }, { status: 201 });
}
