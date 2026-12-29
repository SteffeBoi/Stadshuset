"use client";

import { useState } from "react";

type ResetRequest = {
  userId: string;
  requestedAt: string;
  user: { username: string; displayName: string };
};

function getErrorMessage(result: unknown) {
  return typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
    ? result.error
    : "Åtgärden kunde inte genomföras.";
}

export function PasswordResetQueue({
  initialRequests,
}: {
  initialRequests: ResetRequest[];
}) {
  const [requests, setRequests] = useState(initialRequests);
  const [active, setActive] = useState<{
    userId: string;
    password: string;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  async function generatePassword(userId: string) {
    setBusyUserId(userId);
    setMessage("");
    try {
      const response = await fetch(`/api/staff/password-resets/${userId}`, {
        method: "POST",
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(getErrorMessage(result));
        return;
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("temporaryPassword" in result) ||
        typeof result.temporaryPassword !== "string"
      ) {
        setMessage("Lösenordet kunde inte visas. Försök igen.");
        return;
      }
      setActive({ userId, password: result.temporaryPassword });
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function copyPassword() {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.password);
      setMessage("Lösenordet är kopierat. Skicka det till personen manuellt.");
    } catch {
      setMessage("Markera lösenordet och kopiera det manuellt.");
    }
  }

  async function acknowledge() {
    if (!active) return;
    setBusyUserId(active.userId);
    try {
      const response = await fetch(
        `/api/staff/password-resets/${active.userId}/ack`,
        { method: "POST" },
      );
      if (!response.ok) {
        setMessage("Begäran kunde inte stängas. Lösenordet visas fortfarande.");
        return;
      }
      setRequests((current) =>
        current.filter((request) => request.userId !== active.userId),
      );
      setActive(null);
      setMessage("Begäran markerades som hanterad.");
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="reset-queue">
      {requests.length === 0 ? (
        <p className="profile-muted">Inga väntande lösenordsbegäranden.</p>
      ) : (
        <ol className="reset-request-list">
          {requests.map((request) => (
            <li className="reset-request-card" key={request.userId}>
              <div>
                <strong>{request.user.displayName}</strong>
                <span>@{request.user.username}</span>
                <time dateTime={request.requestedAt}>
                  {new Intl.DateTimeFormat("sv-SE", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Europe/Stockholm",
                  }).format(new Date(request.requestedAt))}
                </time>
              </div>
              <button
                className="secondary-submit"
                disabled={busyUserId !== null}
                onClick={() => void generatePassword(request.userId)}
                type="button"
              >
                {busyUserId === request.userId
                  ? "Skapar..."
                  : "Skapa engångslösenord"}
              </button>
            </li>
          ))}
        </ol>
      )}

      {active && (
        <section className="temporary-password-panel" aria-live="polite">
          <h2>Nytt engångslösenord</h2>
          <p>
            Skicka lösenordet manuellt till personen. Det visas inte igen efter
            att du stängt rutan. Personen måste byta lösenord vid nästa inloggning.
          </p>
          <label htmlFor="temporary-password">Engångslösenord</label>
          <input
            id="temporary-password"
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={active.password}
          />
          <div className="temporary-password-actions">
            <button className="secondary-submit" onClick={() => void copyPassword()} type="button">
              Kopiera lösenord
            </button>
            <button
              className="account-submit"
              disabled={busyUserId !== null}
              onClick={() => void acknowledge()}
              type="button"
            >
              OK, jag har kopierat
            </button>
          </div>
        </section>
      )}
      <p className="account-form-message" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
