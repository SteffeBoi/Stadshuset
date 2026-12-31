import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { NotificationMenu } from "./notification-menu";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const notifications = user && !user.mustChangePassword
    ? await prisma.notification.findMany({
        where: { userId: user.id, readAt: null },
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, href: true, createdAt: true },
      })
    : [];

  return (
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
        <nav className="header-account-nav" aria-label="Konto">
          {user ? (
            <>
              {!user.mustChangePassword && (
                <NotificationMenu
                  initialNotifications={notifications.map((notification) => ({
                    ...notification,
                    createdAt: notification.createdAt.toISOString(),
                  }))}
                />
              )}
              <UserMenu />
            </>
          ) : (
            <>
              <Link className="header-action" href="/logga-in">
                Logga in
              </Link>
              <Link className="header-action header-action-primary" href="/registrera">
                Registrera
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
