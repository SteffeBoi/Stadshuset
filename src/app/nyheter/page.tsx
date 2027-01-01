import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { canPublishNews } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "../site-header";

export const instant = false;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(date);
}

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
        editedAt: true,
        editedByName: true,
        coverImage: { select: { id: true, altText: true } },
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
            articles.map((article) => (
              <article className="news-card" key={article.id}>
                {article.coverImage ? (
                  <Link
                    aria-label={`Läs hela artikeln: ${article.title}`}
                    className="news-card-cover-link"
                    href={`/nyheter/${encodeURIComponent(article.id)}`}
                  >
                    <Image
                      alt={article.coverImage.altText}
                      className="news-card-cover"
                      height={600}
                      src={`/api/news/images/${article.coverImage.id}`}
                      unoptimized
                      width={1200}
                    />
                  </Link>
                ) : null}
                <p className="news-card-meta">
                  <time dateTime={article.createdAt.toISOString()}>
                    {formatDate(article.createdAt)}
                  </time>
                  <span aria-hidden="true"> · </span>
                  <span>{article.authorName}</span>
                </p>
                {article.editedAt && article.editedByName && (
                  <p className="news-card-edit-meta">
                    Redigerad{" "}
                    <time dateTime={article.editedAt.toISOString()}>
                      {formatDate(article.editedAt)}
                    </time>{" "}
                    av {article.editedByName}
                  </p>
                )}
                <h2>
                  <Link href={`/nyheter/${encodeURIComponent(article.id)}`}>
                    {article.title}
                  </Link>
                </h2>
                <p>{article.excerpt}</p>
                <Link
                  aria-label={`Läs hela artikeln: ${article.title}`}
                  className="news-read-more"
                  href={`/nyheter/${encodeURIComponent(article.id)}`}
                >
                  Läs hela artikeln <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))
          )}
        </section>
      </main>
      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
