"use client";

import { useState } from "react";
import type { FormEvent } from "react";

const colors = [
  { value: "PINK", label: "Rosa" },
  { value: "YELLOW", label: "Gul" },
  { value: "GREEN", label: "Grön" },
  { value: "BLUE", label: "Blå" },
  { value: "RED", label: "Röd" },
] as const;

type BulletinColor = (typeof colors)[number]["value"];
type Placement = "manual" | "random";

type BulletinPost = {
  id: string;
  body: string;
  color: BulletinColor;
  position: number;
  createdAt: string;
};

function isBulletinPost(value: unknown): value is BulletinPost {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "body" in value &&
    "color" in value &&
    "position" in value &&
    "createdAt" in value &&
    typeof value.id === "string" &&
    typeof value.body === "string" &&
    colors.some((color) => color.value === value.color) &&
    typeof value.position === "number" &&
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

function formatTime(createdAt: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(new Date(createdAt));
}

export function BulletinBoard({
  initialPosts,
}: {
  initialPosts: BulletinPost[];
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [body, setBody] = useState("");
  const [color, setColor] = useState<BulletinColor>("YELLOW");
  const [placement, setPlacement] = useState<Placement>("manual");
  const [selectedPosition, setSelectedPosition] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isFull = posts.length === 30;

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (placement === "manual" && selectedPosition === null) {
      setMessage("Välj en ledig plats på korktavlan först.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/bulletin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body,
          color,
          placement,
          ...(placement === "manual" ? { position: selectedPosition } : {}),
        }),
      });
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setMessage(
          `Servern svarade med fel (${response.status}). Kontrollera serverns terminal.`,
        );
        return;
      }

      if (!response.ok) {
        setMessage(getErrorMessage(result));
        return;
      }

      if (!isBulletinPost(result)) {
        setMessage("Lappen publicerades, men kunde inte visas direkt.");
        return;
      }

      setPosts((currentPosts) =>
        [
          ...currentPosts.filter((post) => post.position !== result.position),
          result,
        ].sort((first, second) => first.position - second.position),
      );
      setBody("");
      setSelectedPosition(null);
      setMessage("Din lapp sitter nu på anslagstavlan.");
    } catch {
      setMessage("Kunde inte nå anslagstavlan. Försök igen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="bulletin-page-board" aria-label="Korktavla">
      <div className="bulletin-cork">
        <div className="bulletin-slots">
          {Array.from({ length: 30 }, (_, position) => {
            const post = posts.find((item) => item.position === position);
            const isSelected = selectedPosition === position;

            if (!post) {
              return (
                <button
                  aria-label={`Välj ledig plats ${position + 1}`}
                  aria-pressed={isSelected}
                  className={`bulletin-empty-slot${isSelected ? " is-selected" : ""}`}
                  disabled={isSubmitting}
                  key={position}
                  onClick={() => setSelectedPosition(position)}
                  type="button"
                >
                  <span aria-hidden="true">+</span>
                  <span>Ledig plats</span>
                </button>
              );
            }

            const noteContent = (
              <>
                <span className="bulletin-note-pin" aria-hidden="true" />
                <time className="bulletin-note-time" dateTime={post.createdAt}>
                  {formatTime(post.createdAt)}
                </time>
                <span className="bulletin-note-body">{post.body}</span>
                {isFull && (
                  <span className="bulletin-note-replace">
                    {isSelected ? "Vald för ersättning" : "Välj för att ersätta"}
                  </span>
                )}
              </>
            );
            const noteClassName = `bulletin-note bulletin-note--${post.color.toLowerCase()}${isSelected ? " is-selected" : ""}`;

            return isFull ? (
              <button
                aria-label={`Lapp ${position + 1}, publicerad ${formatTime(post.createdAt)}. Välj för att ersätta.`}
                aria-pressed={isSelected}
                className={noteClassName}
                disabled={isSubmitting}
                key={post.id}
                onClick={() => {
                  setPlacement("manual");
                  setSelectedPosition(position);
                }}
                title={`Publicerad ${formatTime(post.createdAt)}`}
                type="button"
              >
                {noteContent}
              </button>
            ) : (
              <article
                aria-label={`Lapp ${position + 1}, publicerad ${formatTime(post.createdAt)}`}
                className={noteClassName}
                key={post.id}
                title={`Publicerad ${formatTime(post.createdAt)}`}
              >
                {noteContent}
              </article>
            );
          })}
        </div>
      </div>

      <form className="bulletin-compose" onSubmit={submitPost}>
        <div className="bulletin-compose-heading">
          <h2>Skriv en lapp</h2>
          <p>Helt anonymt · Max 200 tecken · En ny lapp per minut</p>
        </div>

        <div className={`bulletin-note bulletin-note--${color.toLowerCase()} bulletin-draft`}>
          <span className="bulletin-note-pin" aria-hidden="true" />
          <label className="sr-only" htmlFor="bulletin-body">
            Text på din post-it
          </label>
          <textarea
            id="bulletin-body"
            maxLength={200}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Skriv något till guilden..."
            required
            rows={5}
            value={body}
          />
          <span className="bulletin-character-count">{body.length}/200</span>
        </div>

        <fieldset className="bulletin-color-picker">
          <legend>Välj färg på post-it-lappen</legend>
          <div className="bulletin-color-options">
            {colors.map((option) => (
              <label className="bulletin-color-choice" key={option.value}>
                <input
                  checked={color === option.value}
                  name="color"
                  onChange={() => setColor(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span
                  aria-hidden="true"
                  className={`bulletin-color-swatch bulletin-note--${option.value.toLowerCase()}`}
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="bulletin-placement-picker">
          <legend>Hur vill du sätta upp lappen?</legend>
          <label>
            <input
              checked={placement === "manual"}
              name="placement"
              onChange={() => setPlacement("manual")}
              type="radio"
              value="manual"
            />
            Välj plats själv
          </label>
          <label>
            <input
              checked={placement === "random"}
              name="placement"
              onChange={() => setPlacement("random")}
              type="radio"
              value="random"
            />
            Slumpa plats
          </label>
        </fieldset>
        <p className="bulletin-placement-hint">
          {placement === "manual"
            ? isFull
              ? "Tavlan är full. Välj en lapp ovan som din nya lapp ska ersätta."
              : "Klicka på en ledig plats på korktavlan ovan."
            : isFull
              ? "Tavlan är full. En befintlig lapp ersätts slumpmässigt."
              : "Vi sätter lappen på en ledig plats åt dig."}
        </p>

        <button
          className="bulletin-publish"
          disabled={
            isSubmitting ||
            body.trim().length === 0 ||
            (placement === "manual" && selectedPosition === null)
          }
          type="submit"
        >
          {isSubmitting ? "Sätter upp lappen..." : "Sätt upp lappen"}
        </button>
        <p className="bulletin-message" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}
