import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { canManageNewsArticle } from "@/lib/news";
import { formatDateTime } from "@/lib/date-time";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { NewsMarkdown } from "../../news-markdown";
import { NewsArticleActions } from "../../news-article-actions";
import { NewsInteractions } from "../../news-interactions";
import { SiteHeader } from "../../site-header";

export const instant = false;

export default async function NewsArticlePage({
  params,
}: PageProps<"/nyheter/[articleId]">) {
  await connection();
  const { articleId } = await params;
  const [article, user] = await Promise.all([
    prisma.newsArticle.findUnique({
      where: { id: articleId },
      select: {
        id: true,
        title: true,
        excerpt: true,
        body: true,
        authorName: true,
        authorUserId: true,
        createdAt: true,
        editedAt: true,
        editedByName: true,
        coverImage: { select: { id: true, altText: true } },
        likes: {
          orderBy: { createdAt: "asc" },
          select: {
            userId: true,
            user: { select: { displayName: true } },
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            body: true,
            createdAt: true,
            editedAt: true,
            deletedAt: true,
            parentId: true,
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarContentType: true,
                updatedAt: true,
              },
            },
          },
        },
      },
    }),
    getCurrentUser(),
  ]);
  if (!article) notFound();

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="news-article-topbar">
          <Link className="news-back-link" href="/nyheter">
            ← Alla nyheter
          </Link>
          {user &&
            !user.mustChangePassword &&
            canManageNewsArticle(user, article.authorUserId) && (
              <NewsArticleActions articleId={article.id} />
            )}
        </div>
        <article className="news-article">
          {article.coverImage && (
            <Image
              alt={article.coverImage.altText}
              className="news-article-cover"
              height={900}
              priority
              src={`/api/news/images/${article.coverImage.id}`}
              unoptimized
              width={1600}
            />
          )}
          <header>
            <p className="eyebrow">Senaste nytt</p>
            <h1>{article.title}</h1>
            <p className="news-article-excerpt">{article.excerpt}</p>
          </header>
          <div className="news-article-body">
            <NewsMarkdown source={article.body} />
          </div>
          <footer className="news-article-footer">
            <p>
              Publicerad{" "}
              <time dateTime={article.createdAt.toISOString()}>
                {formatDateTime(article.createdAt)}
              </time>{" "}
              av {article.authorName}
            </p>
            {article.editedAt && article.editedByName && (
              <p>
                Redigerad{" "}
                <time dateTime={article.editedAt.toISOString()}>
                  {formatDateTime(article.editedAt)}
                </time>{" "}
                av {article.editedByName}
              </p>
            )}
          </footer>
          <NewsInteractions
            articleId={article.id}
            commentBlocked={user?.commentBlocked ?? false}
            comments={article.comments.map((comment) => ({
              ...comment,
              createdAt: comment.createdAt.toISOString(),
              editedAt: comment.editedAt?.toISOString() ?? null,
              deletedAt: comment.deletedAt?.toISOString() ?? null,
              user: {
                ...comment.user,
                updatedAt: comment.user.updatedAt.toISOString(),
              },
            }))}
            currentUserId={user?.id ?? null}
            currentUserIsAdmin={user?.isAdmin ?? false}
            currentUserName={user?.displayName ?? null}
            currentUserRole={user?.role ?? null}
            initialLiked={
              !!user && article.likes.some((like) => like.userId === user.id)
            }
            likes={article.likes.map((like) => ({
              userId: like.userId,
              displayName: like.user.displayName,
            }))}
          />
        </article>
      </main>
      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
