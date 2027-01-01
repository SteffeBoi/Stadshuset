"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ApplicationForm() {
  const router = useRouter();
  const [characterName, setCharacterName] = useState("");
  const [discordName, setDiscordName] = useState("");
  const [wantsToRaid, setWantsToRaid] = useState(true);
  const [experience, setExperience] = useState("");
  const [ambitions, setAmbitions] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  return (
    <form
      className="application-form"
      onSubmit={async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setMessage("");
        try {
          const response = await fetch("/api/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              characterName,
              discordName,
              wantsToRaid,
              experience: wantsToRaid ? experience : "",
              ambitions: wantsToRaid ? ambitions : "",
              description,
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
                : "Ansökan kunde inte skickas.",
            );
            return;
          }
          router.refresh();
        } catch {
          setMessage("Ansökan kunde inte skickas.");
        } finally {
          setIsSubmitting(false);
        }
      }}
    >
      <label>
        Karaktärsnamn
        <input
          maxLength={48}
          onChange={(event) => setCharacterName(event.target.value)}
          required
          value={characterName}
        />
      </label>
      <label>
        Discord-användarnamn
        <input
          maxLength={48}
          onChange={(event) => setDiscordName(event.target.value)}
          required
          value={discordName}
        />
      </label>
      <fieldset className="application-choice">
        <legend>Jag vill mörda drakar med Stadshuset</legend>
        <label>
          <input
            checked={wantsToRaid}
            name="wantsToRaid"
            onChange={() => setWantsToRaid(true)}
            type="radio"
          />
          Ja
        </label>
        <label>
          <input
            checked={!wantsToRaid}
            name="wantsToRaid"
            onChange={() => setWantsToRaid(false)}
            type="radio"
          />
          Nej
        </label>
      </fieldset>
      <label>
        Tidigare erfarenhet
        <span>Beskriv dina tidigare erfarenheter av raiding i WoW.</span>
        <textarea
          disabled={!wantsToRaid}
          onChange={(event) => setExperience(event.target.value)}
          rows={5}
          value={experience}
        />
      </label>
      <label>
        Ambitionsnivå
        <span>Vad har du för ambitioner med WoW och raiding?</span>
        <textarea
          disabled={!wantsToRaid}
          onChange={(event) => setAmbitions(event.target.value)}
          rows={5}
          value={ambitions}
        />
      </label>
      <label>
        Beskriv dig själv
        <span>Berätta för oss vem du är!</span>
        <textarea
          onChange={(event) => setDescription(event.target.value)}
          required
          rows={6}
          value={description}
        />
      </label>
      <button
        className="secondary-submit"
        disabled={
          isSubmitting ||
          !characterName.trim() ||
          !discordName.trim() ||
          !description.trim() ||
          (wantsToRaid && (!experience.trim() || !ambitions.trim()))
        }
        type="submit"
      >
        {isSubmitting ? "Skickar..." : "Skicka in"}
      </button>
      <p aria-live="polite" className="application-message">{message}</p>
    </form>
  );
}
