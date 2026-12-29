import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "../site-header";
import { PasswordChangeForm } from "../password-change-form";

export const instant = false;

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/logga-in");

  return (
    <>
      <SiteHeader />
      <main className="page-main auth-main">
        <section className="auth-card">
          <p className="eyebrow">Kontosäkerhet</p>
          <h1>Byt lösenord</h1>
          {user.mustChangePassword && (
            <p className="auth-intro">
              Du måste välja ett eget lösenord innan du kan fortsätta.
            </p>
          )}
          <PasswordChangeForm />
          {!user.mustChangePassword && (
            <p className="auth-switch">
              <Link href="/min-sida">Tillbaka till Min sida</Link>
            </p>
          )}
        </section>
      </main>
    </>
  );
}
