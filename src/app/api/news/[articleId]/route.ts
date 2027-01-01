import { isSameOrigin } from "@/lib/account-security";
import { canManageNewsArticle } from "@/lib/news";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const MAX_TITLE_LENGTH = 120;
const MAX_EXCERPT_LENGTH = 320;
const MAX_BODY_LENGTH = 20_000;

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/news/[articleId]">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (actor.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }

  const { articleId } = await params;
  const [article, currentActor] = await Promise.all([
    prisma.newsArticle.findUnique({
      where: { id: articleId },
      select: { authorUserId: true },
    }),
    prisma.user.findUnique({
      where: { id: actor.id },
      select: { id: true, displayName: true, isAdmin: true, mustChangePassword: true },
    }),
  ]);
  if (!article) return Response.json({ error: "Artikeln hittades inte." }, { status: 404 });
  if (!currentActor || currentActor.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }
  if (!canManageNewsArticle(currentActor, article.authorUserId)) {
    return Response.json({ error: "Du saknar behörighet att redigera artikeln." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Artikeln kunde inte läsas." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("title" in payload) ||
    !("excerpt" in payload) ||
    !("body" in payload) ||
    typeof payload.title !== "string" ||
    typeof payload.excerpt !== "string" ||
    typeof payload.body !== "string"
  ) {
    return Response.json({ error: "Fyll i artikelns alla fält." }, { status: 400 });
  }

  const title = payload.title.trim();
  const excerpt = payload.excerpt.trim();
  const body = payload.body.trim();
  if (
    title.length === 0 ||
    title.length > MAX_TITLE_LENGTH ||
    excerpt.length === 0 ||
    excerpt.length > MAX_EXCERPT_LENGTH ||
    body.length === 0 ||
    body.length > MAX_BODY_LENGTH ||
    body.includes("upload-image:")
  ) {
    return Response.json(
      { error: "Kontrollera artikelns längd och att alla fält är ifyllda." },
      { status: 400 },
    );
  }

  const updatedArticle = await prisma.newsArticle.update({
    where: { id: articleId },
    data: {
      title,
      excerpt,
      body,
      editedAt: new Date(),
      editedByName: currentActor.displayName,
    },
    select: { id: true },
  });
  return Response.json(updatedArticle, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function DELETE(
  request: Request,
  { params }: RouteContext<"/api/news/[articleId]">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (actor.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }

  const { articleId } = await params;
  const article = await prisma.newsArticle.findUnique({
    where: { id: articleId },
    select: { authorUserId: true },
  });
  if (!article) return Response.json({ error: "Artikeln hittades inte." }, { status: 404 });
  if (!canManageNewsArticle(actor, article.authorUserId)) {
    return Response.json({ error: "Du saknar behörighet att ta bort artikeln." }, { status: 403 });
  }

  await prisma.newsArticle.delete({ where: { id: articleId } });
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
