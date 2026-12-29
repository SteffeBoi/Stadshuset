"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type BulletinPost = {
  id: string;
  body: string;
  createdAt: string;
};

function isBulletinPost(value: unknown): value is BulletinPost {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "body" in value &&
    "createdAt" in value &&
    typeof value.id === "string" &&
    typeof value.body === "string" &&
    typeof value.createdAt === "string"
  );
}

function getErrorMessage(value: unknown) {
  return typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
    ? value.error
    : "Inlägget kunde inte publiceras.";
}

export function BulletinBoard({
  initialPosts,
}: {
  initialPosts: BulletinPost[];
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/bulletin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        setMessage(getErrorMessage(result));
        return;
      }

      if (!isBulletinPost(result)) {
        setMessage("Inlägget publicerades, men kunde inte visas direkt.");
        return;
      }

      setPosts((currentPosts) =>
        [
          { id: result.id, body: result.body, createdAt: result.createdAt },
          ...currentPosts,
        ].slice(0, 50),
      );
      setBody("");
      setMessage("Ditt anonyma inlägg har publicerats.");
    } catch {
      setMessage("Kunde inte nå anslagstavlan. Försök igen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="bulletin" aria-labelledby="bulletin-heading">
      <div className="section-heading">
        <h2 id="bulletin-heading">Anslagstavlan</h2>
        <p>Skriv en hälsning eller dela något med guilden — helt anonymt.</p>
      </div>

      <form className="bulletin-form" onSubmit={submitPost}>
        <label htmlFor="bulletin-body">Ditt meddelande</label>
        <textarea
          id="bulletin-body"
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={1_000}
          rows={4}
          placeholder="Vad vill du berätta för guilden?"
          required
        />
        <div className="bulletin-form-footer">
          <p>Max 1 000 tecken. Du kan publicera ett nytt inlägg varje minut.</p>
          <button
            type="submit"
            disabled={isSubmitting || body.trim().length === 0}
          >
            {isSubmitting ? "Publicerar..." : "Publicera anonymt"}
          </button>
        </div>
        <p className="bulletin-message" aria-live="polite">
          {message}
        </p>
      </form>

      <div className="bulletin-posts">
        {posts.length === 0 ? (
          <p className="bulletin-empty">Det finns inga inlägg ännu. Bli först!</p>
        ) : (
          posts.map((post) => (
            <article className="bulletin-post" key={post.id}>
              <p className="bulletin-post-meta">
                Anonym ·{" "}
                <time dateTime={post.createdAt}>
                  {new Intl.DateTimeFormat("sv-SE", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Europe/Stockholm",
                  }).format(new Date(post.createdAt))}
                </time>
              </p>
              <p className="bulletin-post-body">{post.body}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
