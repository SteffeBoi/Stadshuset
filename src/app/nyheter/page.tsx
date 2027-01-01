import Link from "next/link";
import { connection } from "next/server";
import { canPublishNews } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { NewsCard } from "../news-card";
import { SiteHeader } from "../site-header";

export const instant = false;

export default async function NewsPage() {
  await connection();
  const [articles, user] = await Promise.all([
    prisma.newsArticle.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        excerpt: true,
        authorName: true,
        createdAt: true,
        coverImage: { select: { id: true, altText: true } },
        _count: { select: { likes: true, comments: true } },
      },
    }),
    getCurrentUser(),
  ]);
  const canPublish =
    user &&
    !user.mustChangePassword &&
    canPublishNews(user.role, user.isAdmin);

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <Link className="news-back-link" href="/">
          ← Till startsidan
        </Link>
        <div className="news-page-heading">
          <p className="eyebrow">Från Stadshuset</p>
          <h1>Senaste nytt</h1>
          <p>Nyheter, uppdateringar och berättelser från hela guilden.</p>
        </div>

        {canPublish && (
          <Link
            className="header-action header-action-primary news-page-create-link"
            href="/nyheter/ny"
          >
            Skriv en nyhet
          </Link>
        )}

        <section className="news-list" aria-label="Nyhetsartiklar">
          {articles.length === 0 ? (
            <p className="news-empty">Det finns inga nyheter publicerade ännu.</p>
          ) : (
            <div className="news-preview-grid">
              {articles.map((article) => (
                <NewsCard
                  key={article.id}
                  {...article}
                  commentCount={article._count.comments}
                  likeCount={article._count.likes}
                />
              ))}
            </div>
          )}
        </section>
      </main>
      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
