import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const MAX_COMMENT_LENGTH = 300;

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
      { error: "Kommentaren måste vara 1–300 tecken." },
      { status: 400 },
    );
  }
  const parentId =
    "parentId" in payload && typeof payload.parentId === "string"
      ? payload.parentId
      : null;
  if ("parentId" in payload && payload.parentId !== null && typeof payload.parentId !== "string") {
    return Response.json({ error: "Kommentaren kan inte besvaras." }, { status: 400 });
  }
  const { articleId } = await params;

  if (!(await prisma.newsArticle.findUnique({ where: { id: articleId }, select: { id: true } }))) {
    return Response.json({ error: "Artikeln hittades inte." }, { status: 404 });
  }
  const result = await prisma.$transaction(async (transaction) => {
    const parent = parentId
      ? await transaction.newsComment.findFirst({
          where: { id: parentId, articleId, deletedAt: null },
          select: {
            id: true,
            parentId: true,
            userId: true,
            parent: { select: { parentId: true } },
          },
        })
      : null;
    if (parentId && !parent) {
      return { error: "Kommentaren kan inte besvaras." as const, status: 400 };
    }
    if (parent?.parentId && parent.parent?.parentId) {
      return {
        error: "Svar kan bara gå tre nivåer djupt." as const,
        status: 400,
      };
    }

    const comment = await transaction.newsComment.create({
      data: { articleId, userId: actor.id, parentId, body },
      select: { id: true },
    });

    if (parent && !parent.parentId && parent.userId !== actor.id) {
      await transaction.notification.create({
        data: {
          userId: parent.userId,
          type: "NEWS_COMMENT_REPLY",
          title: `${actor.displayName} har svarat på din kommentar`,
          href: `/nyheter/${encodeURIComponent(articleId)}#comment-${encodeURIComponent(parent.id)}`,
          sourceKey: `news-comment-reply:${comment.id}`,
        },
      });
    }
    return { ok: true as const };
  });
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({ ok: true }, { status: 201 });
}
