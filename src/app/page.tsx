import { auth, signIn, signOut } from "@/auth";
import Link from "next/link";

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
      "Möt officerarna och lär känna personerna bakom guildens beslut.",
  },
  {
    title: "Senaste nytt",
    description:
      "Uppdateringar och nyheter från Stadshuset, publicerade av våra admins.",
  },
  {
    title: "Jobba hos oss",
    description:
      "Ny i gemenskapen? Skicka in en ansökan och bli en del av Stadshuset.",
  },
];

export default async function Home() {
  const session = await auth();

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
          {/*session?.user ? (
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button className="header-action" type="submit">
                Logga ut
              </button>
            </form>
          ) : (
            <form
              action={async () => {
                "use server";
                await signIn("discord", { redirectTo: "/" });
              }}
            >
              <button className="header-action" type="submit">
                Logga in med Discord
              </button>
            </form>
          )*/}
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

        <p className="status-note">
          <strong>Portalen byggs upp.</strong> Inloggning och grundstrukturen är
          på plats. Fler funktioner öppnar snart.
        </p>
      </main>

      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
