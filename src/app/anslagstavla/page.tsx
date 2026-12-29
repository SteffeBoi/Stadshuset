import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { connection } from "next/server";
import { BulletinBoard } from "../bulletin-board";
import { SiteHeader } from "../site-header";

export const instant = false;

export default async function BulletinPage() {
  await connection();
  const posts = await prisma.bulletinPost.findMany({
    where: { position: { not: null } },
    orderBy: { position: "asc" },
    select: { id: true, body: true, color: true, position: true, createdAt: true },
  });
  const activePosts = posts.flatMap((post) =>
    post.position === null
      ? []
      : [{ ...post, position: post.position, createdAt: post.createdAt.toISOString() }],
  );

  return (
    <>
      <SiteHeader />

      <main className="page-main">
        <Link className="bulletin-back-link" href="/">
          ← Till startsidan
        </Link>
        <section className="bulletin-page-heading">
          <p className="eyebrow">Lämna ett meddelande till guilden</p>
          <h1>Anslagstavlan</h1>
          <p>
            Välj en färgglad post-it, skriv en hälsning och sätt upp den på
            korktavlan.
          </p>
        </section>
        <BulletinBoard
          initialPosts={activePosts}
        />
      </main>

      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
