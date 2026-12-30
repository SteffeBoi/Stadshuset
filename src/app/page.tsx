import { prisma } from "@/lib/prisma";
import { connection } from "next/server";
import Link from "next/link";
import { SiteHeader } from "./site-header";

export const instant = false;

const services = [
  {
    title: "Kommunfullmäktige",
    description:
      "Möt dina ledamöter och lär känna personerna bakom guildens beslut.",
    href: "/kommunfullmaktige",
  },
  {
    title: "Jobba hos oss",
    description:
      "Ny i gemenskapen? Skicka in en ansökan och bli en del av Stadshuset.",
    href: "/ansok",
  },
  {
    title: "Anslagstavlan",
    description:
      "En plats för guildens röster, med möjlighet att skriva anonymt.",
    href: "/anslagstavla",
  },
  {
    title: "Senaste nytt",
    description:
      "Uppdateringar och nyheter från Stadshuset, publicerade av våra publika tjänare.",
    href: "/nyheter",
  },
];

export default async function Home() {
  await connection();
  const posts = await prisma.bulletinPost.findMany({
    where: { position: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: { id: true, body: true, color: true, createdAt: true },
  });

  return (
    <>
      <SiteHeader />

      <main className="page-main">
        <section className="hero">
          <p className="eyebrow">World of Warcraft-guild</p>
          <h1>Välkommen till Stadshuset</h1>
          <p>
            Gemenskap, äventyr och ordning i Azeroth. Här samlar vi allt som
            händer i guilden — från anslagstavlan till nästa stora äventyr.
          </p>
        </section>

        <section className="bulletin-preview" aria-labelledby="bulletin-heading">
          <div className="bulletin-preview-heading">
            <div>
              <p className="eyebrow">Nytt på korktavlan</p>
              <h2 id="bulletin-heading">Anslagstavlan</h2>
            </div>
            <Link className="bulletin-board-link" href="/anslagstavla">
              Gå till anslagstavlan <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="bulletin-preview-cork">
            {posts.length === 0 ? (
              <p className="bulletin-preview-empty">
                Korktavlan är tom — bli den första att sätta upp en lapp!
              </p>
            ) : (
              posts.map((post) => (
                <article
                  className={`bulletin-note bulletin-note--${post.color.toLowerCase()}`}
                  key={post.id}
                  title={`Publicerad ${new Intl.DateTimeFormat("sv-SE", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Europe/Stockholm",
                  }).format(post.createdAt)}`}
                >
                  <span className="bulletin-note-pin" aria-hidden="true" />
                  <time
                    className="bulletin-note-time"
                    dateTime={post.createdAt.toISOString()}
                  >
                    {new Intl.DateTimeFormat("sv-SE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Europe/Stockholm",
                    }).format(post.createdAt)}
                  </time>
                  <span className="bulletin-note-body">{post.body}</span>
                </article>
              ))
            )}
          </div>
        </section>

        <section aria-labelledby="services-heading">
          <div className="section-heading">
            <h2 id="services-heading">Våra verksamheter</h2>
            <p>En gemensam plats för hela guilden</p>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <Link className="service-card" href={service.href} key={service.title}>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </Link>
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
