import { prisma } from "@/lib/prisma";
import { connection } from "next/server";
import Link from "next/link";
import { BulletinBoard } from "./bulletin-board";

export const instant = false;

const services = [
  {
    title: "Anslagstavlan",
    description:
      "En plats för guildens röster, med möjlighet att skriva anonymt.",
  },
  {
    title: "Kommunfullmäktige",
    description:
      "Möt dina ledamöter och lär känna personerna bakom guildens beslut.",
  },
  {
    title: "Senaste nytt",
    description:
      "Uppdateringar och nyheter från Stadshuset, publicerade av våra publika tjänare.",
  },
  {
    title: "Jobba hos oss",
    description:
      "Ny i gemenskapen? Skicka in en ansökan och bli en del av Stadshuset.",
  },
];

export default async function Home() {
  await connection();
  const posts = await prisma.bulletinPost.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, body: true, createdAt: true },
  });

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/" aria-label="Stadshuset startsida">
            <span className="brand-mark" aria-hidden="true">
              S
            </span>
            <span>
              <span className="brand-name">Stadshuset</span>
              <span className="brand-tagline">Azeroths kommunhus</span>
            </span>
          </Link>
        </div>
      </header>

      <main className="page-main">
        <section className="hero">
          <p className="eyebrow">World of Warcraft-guild</p>
          <h1>Välkommen till Stadshuset</h1>
          <p>
            Gemenskap, äventyr och ordning i Azeroth. Här samlar vi allt som
            händer i guilden — från anslagstavlan till nästa stora äventyr.
          </p>
        </section>

        <BulletinBoard
          initialPosts={posts.map((post: {
            id: string;
            body: string;
            createdAt: Date;
          }) => ({
            ...post,
            createdAt: post.createdAt.toISOString(),
          }))}
        />

        <section aria-labelledby="services-heading">
          <div className="section-heading">
            <h2 id="services-heading">Våra verksamheter</h2>
            <p>En gemensam plats för hela guilden</p>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <article className="service-card" key={service.title}>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </article>
            ))}
          </div>
        </section>

      </main>

      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
