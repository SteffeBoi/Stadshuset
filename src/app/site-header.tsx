import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { roleLabels } from "@/lib/roles";
import { SignOutButton } from "./sign-out-button";

export async function SiteHeader() {
  const user = await getCurrentUser();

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
              <span className="header-account-name">
                {user.displayName} · {roleLabels[user.role]}
              </span>
              <Link className="header-action" href="/min-sida">
                Min sida
              </Link>
              <SignOutButton />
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
