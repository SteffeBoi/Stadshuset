import { redirect } from "next/navigation";
import { connection } from "next/server";
import { canPublishNews } from "@/lib/roles";
import { getCurrentUser } from "@/lib/session";
import { NewsPublisher } from "../../news-publisher";
import { SiteHeader } from "../../site-header";

export const instant = false;

export default async function NewNewsArticlePage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/logga-in");
  if (user.mustChangePassword) redirect("/byt-losenord");
  if (!canPublishNews(user.role, user.isAdmin)) redirect("/nyheter");

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="news-page-heading">
          <p className="eyebrow">Från Stadshuset</p>
          <h1>Publicera en nyhet</h1>
          <p>Skriv en uppdatering till hela guilden.</p>
        </div>
        <NewsPublisher />
      </main>
      <footer className="site-footer">
        Stadshuset · En hemsida för vår World of Warcraft-guild
      </footer>
    </>
  );
}
