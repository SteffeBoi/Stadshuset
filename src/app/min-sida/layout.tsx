import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "../site-header";
import { roleLabels } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AccountLayout({
  children,
}: LayoutProps<"/min-sida">) {
  const user = await getCurrentUser();
  if (!user) redirect("/logga-in");
  if (user.mustChangePassword) redirect("/byt-losenord");
  const pendingResetCount =
    user.role === "GOD"
      ? await prisma.passwordResetRequest.count({ where: { resolvedAt: null } })
      : 0;

  return (
    <>
      <SiteHeader />
      <main className="page-main account-main">
        <aside className="account-sidebar" aria-label="Min sida">
          <div className="account-sidebar-person">
            <strong>{user.displayName}</strong>
            <span>{roleLabels[user.role]}</span>
          </div>
          <nav className="account-sidebar-nav">
            <Link href="/min-sida">Profil</Link>
            <Link href="/min-sida/anstallda">Anställda</Link>
            {user.role === "GOD" && (
              <Link href="/min-sida/hjalp-folket">
                Hjälp folket
                {pendingResetCount > 0 && (
                  <span className="sidebar-notification" aria-label={`${pendingResetCount} väntande`}>
                    {pendingResetCount}
                  </span>
                )}
              </Link>
            )}
          </nav>
        </aside>
        <section className="account-content">{children}</section>
      </main>
    </>
  );
}
