"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ApplicationStatus } from "@prisma/client";
import { applicationStatusLabels } from "@/lib/application-status";

export type ApplicationCommentData = {
  id: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
  user: { displayName: string };
};


export function ApplicationView({
  applicationId,
  status,
  characterName,
  discordName,
  wantsToRaid,
  experience,
  ambitions,
  description,
  comments,
  canManage,
}: {
  applicationId: string;
  status: ApplicationStatus;
  characterName: string;
  discordName: string;
  wantsToRaid: boolean;
  experience: string;
  ambitions: string;
  description: string;
  comments: ApplicationCommentData[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [isInternal, setIsInternal] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus>(status);
  const [isWorking, setIsWorking] = useState(false);
  const [message, setMessage] = useState("");

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsWorking(true);
    setMessage("");
    try {
      const response = await fetch(`/api/applications/${applicationId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: comment,
          isInternal: canManage ? isInternal : false,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Kommentaren kunde inte skickas.",
        );
        return;
      }
      setComment("");
      router.refresh();
    } catch {
      setMessage("Kommentaren kunde inte skickas.");
    } finally {
      setIsWorking(false);
    }
  }

  async function updateStatus() {
    setIsWorking(true);
    setMessage("");
    try {
      const response = await fetch(`/api/applications/${applicationId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: selectedStatus }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Statusen kunde inte ändras.",
        );
        return;
      }
      router.refresh();
    } catch {
      setMessage("Statusen kunde inte ändras.");
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div className="application-view">
      <section className="profile-section">
        <h2>Ansökan</h2>
        <p><strong>Status:</strong> {applicationStatusLabels[status]}</p>
        <dl className="application-details">
          <div><dt>Karaktärsnamn</dt><dd>{characterName}</dd></div>
          <div><dt>Discord-användarnamn</dt><dd>{discordName}</dd></div>
          <div><dt>Jag vill mörda drakar med Stadshuset</dt><dd>{wantsToRaid ? "Ja" : "Nej"}</dd></div>
          {wantsToRaid && (
            <>
              <div><dt>Tidigare erfarenhet</dt><dd>{experience}</dd></div>
              <div><dt>Ambitionsnivå</dt><dd>{ambitions}</dd></div>
            </>
          )}
          <div><dt>Beskriv dig själv</dt><dd>{description}</dd></div>
        </dl>
      </section>

      {canManage && (
        <section className="profile-section">
          <h2>Ändra status</h2>
          <select
            className="application-status-select"
            onChange={(event) => setSelectedStatus(event.target.value as ApplicationStatus)}
            value={selectedStatus}
          >
            {Object.entries(applicationStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button
            className="secondary-submit"
            disabled={isWorking || selectedStatus === status}
            onClick={() => void updateStatus()}
            type="button"
          >
            Spara status
          </button>
        </section>
      )}

      <section className="profile-section">
        <h2>Kommentarer</h2>
        {comments.length === 0 ? (
          <p className="profile-muted">Inga kommentarer ännu.</p>
        ) : (
          <div className="application-comments">
            {comments.map((item) => (
              <article className="application-comment" key={item.id}>
                <strong>{item.user.displayName}</strong>
                {canManage && item.isInternal && (
                  <span className="application-internal">Intern</span>
                )}
                <p>{item.body}</p>
                <time dateTime={item.createdAt}>
                  {new Intl.DateTimeFormat("sv-SE", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(item.createdAt))}
                </time>
              </article>
            ))}
          </div>
        )}

        <form className="application-comment-form" onSubmit={submitComment}>
          {canManage && (
            <fieldset className="application-choice">
              <legend>Kommentartyp</legend>
              <label>
                <input
                  checked={isInternal}
                  onChange={() => setIsInternal(true)}
                  type="radio"
                />
                Intern
              </label>
              <label>
                <input
                  checked={!isInternal}
                  onChange={() => setIsInternal(false)}
                  type="radio"
                />
                Utåt
              </label>
            </fieldset>
          )}
          <label>
            Kommentar
            <textarea
              onChange={(event) => setComment(event.target.value)}
              required
              rows={4}
              value={comment}
            />
          </label>
          <button
            className="secondary-submit"
            disabled={isWorking || !comment.trim()}
            type="submit"
          >
            Lägg till kommentar
          </button>
        </form>
        <p aria-live="polite" className="application-message">{message}</p>
      </section>
    </div>
  );
}
