import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "../auth-form";
import { SiteHeader } from "../site-header";
import { getCurrentUser } from "@/lib/session";

export const instant = false;

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/min-sida");

  return (
    <>
      <SiteHeader />
      <main className="page-main auth-main">
        <section className="auth-card">
          <p className="eyebrow">Bli en del av Stadshuset</p>
          <h1>Skapa konto</h1>
          <p className="auth-intro">
            Du behöver bara välja ett användarnamn och lösenord. Ingen e-post
            behövs.
          </p>
          <AuthForm mode="register" />
          <p className="auth-switch">
            Har du redan ett konto? <Link href="/logga-in">Logga in</Link>
          </p>
        </section>
      </main>
    </>
  );
}
