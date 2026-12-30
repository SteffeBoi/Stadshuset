"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Candidate = { id: string; displayName: string; username: string };

export function ChairpersonSuccession({ candidates }: { candidates: Candidate[] }) {
  const router = useRouter();
  const [successorId, setSuccessorId] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function resign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const successor = candidates.find((candidate) => candidate.id === successorId);
    if (
      !successor ||
      !window.confirm(
        `Lämna ordförandeposten och utse ${successor.displayName} till ny ordförande?`,
      )
    ) {
      return;
    }

    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/staff/resign-chairperson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ successorId }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Överlämningen misslyckades.",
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
    <section className="profile-section">
      <h2>Lämna ordförandeposten</h2>
      <p>
        Du måste utse en efterträdare innan du kan lämna posten. Överlämningen
        sker direkt.
      </p>
      {candidates.length === 0 ? (
        <p className="profile-muted">
          Det finns inga möjliga efterträdare. En Medborgare behöver först bli Kommunalt anställd.
        </p>
      ) : (
        <form className="staff-role-form" onSubmit={resign}>
          <label htmlFor="mayor-successor">Ny ordförande</label>
          <select
            id="mayor-successor"
            onChange={(event) => setSuccessorId(event.target.value)}
            required
            value={successorId}
          >
            <option value="">Välj en efterträdare...</option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.displayName} (@{candidate.username})
              </option>
            ))}
          </select>
          <button className="danger-button" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Överlämnar..." : "Utse och lämna"}
          </button>
        </form>
      )}
      <p className="account-form-message" aria-live="polite">{message}</p>
    </section>
  );
}
