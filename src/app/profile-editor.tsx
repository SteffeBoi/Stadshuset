"use client";

import Image from "next/image";
import { useState } from "react";
import type { CharacterClass } from "@prisma/client";

const characterClasses: { value: CharacterClass; label: string }[] = [
  { value: "WARRIOR", label: "Warrior" },
  { value: "PALADIN", label: "Paladin" },
  { value: "HUNTER", label: "Hunter" },
  { value: "ROGUE", label: "Rogue" },
  { value: "PRIEST", label: "Priest" },
  { value: "SHAMAN", label: "Shaman" },
  { value: "MAGE", label: "Mage" },
  { value: "WARLOCK", label: "Warlock" },
  { value: "MONK", label: "Monk" },
  { value: "DRUID", label: "Druid" },
  { value: "DEMON_HUNTER", label: "Demon Hunter" },
  { value: "DEATH_KNIGHT", label: "Death Knight" },
  { value: "EVOKER", label: "Evoker" },
];

type Character = { id: string; name: string; class: CharacterClass };

function getErrorMessage(result: unknown) {
  return typeof result === "object" &&
    result !== null &&
    "error" in result &&
    typeof result.error === "string"
    ? result.error
    : "Ändringen kunde inte sparas.";
}

function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/u).length : 0;
}

export function ProfileEditor({
  avatarUrl,
  bio: initialBio,
  characters: initialCharacters,
  displayName: initialDisplayName,
  username,
}: {
  avatarUrl: string | null;
  bio: string;
  characters: Character[];
  displayName: string;
  username: string;
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [bio, setBio] = useState(initialBio);
  const [characters, setCharacters] = useState(initialCharacters);
  const [avatar, setAvatar] = useState(avatarUrl);
  const [characterName, setCharacterName] = useState("");
  const [characterClass, setCharacterClass] = useState<CharacterClass>("WARRIOR");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, bio }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(getErrorMessage(result));
        return;
      }
      setMessage("Profilen har sparats.");
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSaving(false);
    }
  }

  async function uploadAvatar(file: File | undefined) {
    if (!file) return;
    setMessage("");
    const formData = new FormData();
    formData.set("avatar", file);
    try {
      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(getErrorMessage(result));
        return;
      }
      setAvatar(`/api/profiles/${encodeURIComponent(username)}/avatar?v=${Date.now()}`);
      setMessage("Profilbilden har sparats.");
    } catch {
      setMessage("Kunde inte ladda upp bilden. Försök igen.");
    }
  }

  async function removeAvatar() {
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!response.ok) {
        setMessage("Profilbilden kunde inte tas bort.");
        return;
      }
      setAvatar(null);
      setMessage("Profilbilden har tagits bort.");
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    }
  }

  async function addCharacter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      const response = await fetch("/api/profile/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: characterName, class: characterClass }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(getErrorMessage(result));
        return;
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("id" in result) ||
        !("name" in result) ||
        !("class" in result) ||
        typeof result.id !== "string" ||
        typeof result.name !== "string" ||
        !characterClasses.some((option) => option.value === result.class)
      ) {
        setMessage("Karaktären lades till, men kunde inte visas direkt.");
        return;
      }
      const newClass = characterClasses.find(
        (option) => option.value === result.class,
      );
      if (!newClass) return;
      const newCharacter: Character = {
        id: result.id,
        name: result.name,
        class: newClass.value,
      };
      setCharacters((current) => [
        ...current,
        newCharacter,
      ]);
      setCharacterName("");
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    }
  }

  async function removeCharacter(character: Character) {
    try {
      const response = await fetch(`/api/profile/characters/${character.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setMessage("Karaktären kunde inte tas bort.");
        return;
      }
      setCharacters((current) => current.filter((item) => item.id !== character.id));
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    }
  }

  return (
    <div className="profile-editor">
      <form className="profile-edit-form" onSubmit={saveProfile}>
        <label htmlFor="display-name">Namn som visas</label>
        <input
          autoComplete="name"
          id="display-name"
          maxLength={40}
          minLength={2}
          onChange={(event) => setDisplayName(event.target.value)}
          required
          value={displayName}
        />
        <p className="account-form-hint">
          Namnet är unikt och visas i Stadshuset. Användarnamnet går inte att ändra.
        </p>

        <label htmlFor="profile-bio">Kort beskrivning</label>
        <textarea
          id="profile-bio"
          maxLength={5_000}
          onChange={(event) => setBio(event.target.value)}
          rows={6}
          value={bio}
        />
        <p className="account-form-hint">{countWords(bio)}/300 ord</p>
        <button className="account-submit" disabled={isSaving} type="submit">
          {isSaving ? "Sparar..." : "Spara profil"}
        </button>
      </form>

      <section className="profile-section">
        <h2>Profilbild</h2>
        <div className="avatar-editor">
          {avatar ? (
            <Image
              alt="Din profilbild"
              className="profile-avatar"
              height={128}
              key={avatar}
              src={avatar}
              unoptimized
              width={128}
            />
          ) : (
            <span className="profile-avatar profile-avatar-placeholder" aria-hidden="true">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="avatar-editor-actions">
            <label className="file-picker">
              Välj bild
              <input
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  void uploadAvatar(event.target.files?.[0]);
                  event.target.value = "";
                }}
                type="file"
              />
            </label>
            {avatar && (
              <button className="text-button" onClick={removeAvatar} type="button">
                Ta bort bild
              </button>
            )}
            <span>JPEG, PNG eller WebP · Max 5 MB</span>
          </div>
        </div>
      </section>

      <section className="profile-section">
        <h2>Mina karaktärer</h2>
        {characters.length === 0 ? (
          <p className="profile-muted">Du har inte lagt till några karaktärer ännu.</p>
        ) : (
          <ul className="character-list character-list-edit">
            {characters.map((character) => (
              <li key={character.id}>
                <span>
                  <strong>{character.name}</strong>
                  <span>
                    {characterClasses.find((item) => item.value === character.class)?.label}
                  </span>
                </span>
                <button
                  aria-label={`Ta bort ${character.name}`}
                  className="text-button"
                  onClick={() => void removeCharacter(character)}
                  type="button"
                >
                  Ta bort
                </button>
              </li>
            ))}
          </ul>
        )}
        <form className="character-add-form" onSubmit={addCharacter}>
          <label htmlFor="character-name">Karaktärens namn</label>
          <input
            id="character-name"
            maxLength={48}
            minLength={2}
            onChange={(event) => setCharacterName(event.target.value)}
            required
            value={characterName}
          />
          <label htmlFor="character-class">Klass</label>
          <select
            id="character-class"
            onChange={(event) => setCharacterClass(event.target.value as CharacterClass)}
            value={characterClass}
          >
            {characterClasses.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button className="secondary-submit" type="submit">
            Lägg till karaktär
          </button>
        </form>
      </section>

      <p className="account-form-message" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
