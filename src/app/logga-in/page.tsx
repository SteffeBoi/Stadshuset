import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "../auth-form";
import { SiteHeader } from "../site-header";
import { getCurrentUser } from "@/lib/session";

export const instant = false;

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/min-sida");

  return (
    <>
      <SiteHeader />
      <main className="page-main auth-main">
        <section className="auth-card">
          <p className="eyebrow">Välkommen tillbaka</p>
          <h1>Logga in</h1>
          <AuthForm mode="login" />
          <p className="auth-switch">
            Inget konto än? <Link href="/registrera">Registrera dig</Link>
          </p>
          <p className="auth-switch">
            <Link href="/glomt-losenord">Glömt lösenord?</Link>
          </p>
        </section>
      </main>
    </>
  );
}
