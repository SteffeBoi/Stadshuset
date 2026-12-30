import Link from "next/link";
import { SiteHeader } from "../site-header";
import { ForgotPasswordForm } from "../forgot-password-form";

export const instant = false;

export default function ForgotPasswordPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main auth-main">
        <section className="auth-card">
          <p className="eyebrow">Behöver du hjälp?</p>
          <h1>Glömt lösenord</h1>
          <p className="auth-intro">
            Ange ditt användarnamn så får en administratör en begäran i Stadshuset. Kontakta
            Carl för att få det nya lösenordet.
          </p>
          <ForgotPasswordForm />
          <p className="auth-switch">
            <Link href="/logga-in">Tillbaka till inloggningen</Link>
          </p>
        </section>
      </main>
    </>
  );
}
