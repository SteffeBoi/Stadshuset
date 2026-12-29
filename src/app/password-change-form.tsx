"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PasswordChangeForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (newPassword !== confirmPassword) {
      setMessage("Lösenorden matchar inte.");
      return;
    }
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Lösenordet kunde inte ändras.",
        );
        return;
      }

      router.push("/min-sida");
      router.refresh();
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <label htmlFor="current-password">Nuvarande lösenord</label>
      <input
        autoComplete="current-password"
        id="current-password"
        onChange={(event) => setCurrentPassword(event.target.value)}
        required
        type="password"
        value={currentPassword}
      />
      <label htmlFor="new-password">Nytt lösenord</label>
      <input
        autoComplete="new-password"
        id="new-password"
        maxLength={128}
        minLength={6}
        onChange={(event) => setNewPassword(event.target.value)}
        required
        type="password"
        value={newPassword}
      />
      <label htmlFor="confirm-new-password">Bekräfta nytt lösenord</label>
      <input
        autoComplete="new-password"
        id="confirm-new-password"
        maxLength={128}
        minLength={6}
        onChange={(event) => setConfirmPassword(event.target.value)}
        required
        type="password"
        value={confirmPassword}
      />
      <p className="account-form-hint">Använd minst 6 tecken.</p>
      <button className="account-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Sparar..." : "Byt lösenord"}
      </button>
      <p className="account-form-message" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
