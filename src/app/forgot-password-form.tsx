"use client";

import { useState } from "react";

export function ForgotPasswordForm() {
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const result: unknown = await response.json();
      setMessage(
        typeof result === "object" &&
          result !== null &&
          "message" in result &&
          typeof result.message === "string"
          ? result.message
          : typeof result === "object" &&
              result !== null &&
              "error" in result &&
              typeof result.error === "string"
            ? result.error
            : "Kontakta Carl så hjälper han dig att få ett nytt lösenord.",
      );
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <label htmlFor="reset-username">Användarnamn</label>
      <input
        autoComplete="username"
        id="reset-username"
        maxLength={24}
        onChange={(event) => setUsername(event.target.value)}
        required
        value={username}
      />
      <button className="account-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Skickar..." : "Kontakta Carl"}
      </button>
      <p className="account-form-message" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
