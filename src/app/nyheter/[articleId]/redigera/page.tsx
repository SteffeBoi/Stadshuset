import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { canManageNewsArticle } from "@/lib/news";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { NewsPublisher } from "../../../news-publisher";
import { SiteHeader } from "../../../site-header";

export const instant = false;

export default async function EditNewsArticlePage({
  params,
}: PageProps<"/nyheter/[articleId]/redigera">) {
  await connection();
  const { articleId } = await params;
  const [user, article] = await Promise.all([
    getCurrentUser(),
    prisma.newsArticle.findUnique({
      where: { id: articleId },
      select: {
        id: true,
        title: true,
        excerpt: true,
        body: true,
        authorUserId: true,
      },
    }),
  ]);
  if (!article) notFound();
  if (!user) redirect("/logga-in");
  if (user.mustChangePassword) redirect("/byt-losenord");
  if (!canManageNewsArticle(user, article.authorUserId)) {
    redirect(`/nyheter/${encodeURIComponent(article.id)}`);
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <Link
          className="news-back-link"
          href={`/nyheter/${encodeURIComponent(article.id)}`}
        >
          ← Tillbaka till artikeln
        </Link>
        <NewsPublisher
          article={{
            id: article.id,
            title: article.title,
            excerpt: article.excerpt,
            body: article.body,
          }}
        />
      </main>
      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
