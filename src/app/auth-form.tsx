"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Det gick inte att logga in.",
        );
        return;
      }

      const redirectTo =
        typeof result === "object" &&
        result !== null &&
        "redirectTo" in result &&
        typeof result.redirectTo === "string"
          ? result.redirectTo
          : "/min-sida";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <label htmlFor="account-username">Användarnamn</label>
      <input
        autoComplete="username"
        id="account-username"
        maxLength={24}
        minLength={3}
        onChange={(event) => setUsername(event.target.value)}
        required
        value={username}
      />
      <label htmlFor="account-password">Lösenord</label>
      <input
        autoComplete={isRegister ? "new-password" : "current-password"}
        id="account-password"
        maxLength={128}
        minLength={isRegister ? 12 : undefined}
        onChange={(event) => setPassword(event.target.value)}
        required
        type="password"
        value={password}
      />
      {isRegister && (
        <p className="account-form-hint">
          Användarnamnet får innehålla a–z, siffror, punkt, bindestreck och
          understreck. Lösenordet ska vara minst 12 tecken.
        </p>
      )}
      <button className="account-submit" disabled={isSubmitting} type="submit">
        {isSubmitting
          ? "Vänta..."
          : isRegister
            ? "Skapa konto"
            : "Logga in"}
      </button>
      <p className="account-form-message" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
