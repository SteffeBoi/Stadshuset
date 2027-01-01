import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/news/[articleId]/likes">,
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
  if (!(await prisma.newsArticle.findUnique({ where: { id: articleId }, select: { id: true } }))) {
    return Response.json({ error: "Artikeln hittades inte." }, { status: 404 });
  }
  await prisma.newsLike.upsert({
    where: { articleId_userId: { articleId, userId: actor.id } },
    create: { articleId, userId: actor.id },
    update: {},
  });
  return Response.json({ liked: true });
}

export async function DELETE(
  request: Request,
  { params }: RouteContext<"/api/news/[articleId]/likes">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }
  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  const { articleId } = await params;
  await prisma.newsLike.deleteMany({ where: { articleId, userId: actor.id } });
  return Response.json({ liked: false });
}
