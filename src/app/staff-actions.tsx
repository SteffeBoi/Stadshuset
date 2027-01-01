"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { UserRole } from "@prisma/client";
import { canAssignRole, canModerateComments, roleLabels, roleOrder } from "@/lib/roles";

export function CommentBlockSetting({
  actorRole,
  actorIsAdmin,
  userId,
  initialBlocked,
}: {
  actorRole: UserRole;
  actorIsAdmin: boolean;
  userId: string;
  initialBlocked: boolean;
}) {
  const [blocked, setBlocked] = useState(initialBlocked);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  if (!canModerateComments(actorRole, actorIsAdmin)) return null;

  async function updateBlocked(nextBlocked: boolean) {
    setIsSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/staff/${userId}/comment-block`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked: nextBlocked }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Inställningen kunde inte sparas.",
        );
        return;
      }
      setBlocked(nextBlocked);
    } catch {
      setMessage("Inställningen kunde inte sparas.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="profile-section">
      <h2>Kommentarer</h2>
      <label className="admin-setting">
        <input
          checked={blocked}
          disabled={isSaving}
          onChange={(event) => void updateBlocked(event.target.checked)}
          type="checkbox"
        />
        Stäng av kommentarsmöjlighet
      </label>
      <p className="account-form-message" aria-live="polite">{message}</p>
    </section>
  );
}

export function AdminSetting({
  userId,
  isAdmin: initialIsAdmin,
  canManage,
}: {
  userId: string;
  isAdmin: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function updateAdminSetting(enabled: boolean) {
    if (
      enabled &&
      !window.confirm("Ge det här kontot administratörsbehörighet?")
    ) {
      return;
    }

    setIsSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/staff/${userId}/admin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAdmin: enabled }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Inställningen kunde inte sparas.",
        );
        return;
      }
      setIsAdmin(enabled);
      router.refresh();
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="profile-section">
      <h2>Administratör</h2>
      <label className="admin-setting">
        <input
          checked={isAdmin}
          disabled={!canManage || isSaving}
          onChange={(event) => void updateAdminSetting(event.target.checked)}
          type="checkbox"
        />
        Administratör
      </label>
      {canManage && (
        <p className="account-form-message" aria-live="polite">
          {message}
        </p>
      )}
    </section>
  );
}

export function StaffActions({
  actorIsAdmin,
  actorRole,
  target,
}: {
  actorIsAdmin: boolean;
  actorRole: UserRole;
  target: {
    id: string;
    username: string;
    displayName: string;
    role: UserRole;
    isAdmin: boolean;
  };
}) {
  const router = useRouter();
  const [role, setRole] = useState<UserRole | "">("");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const choices = roleOrder.filter(
    (candidate) =>
      candidate !== target.role &&
      canAssignRole(actorRole, actorIsAdmin, target.role, target.isAdmin, candidate),
  );

  async function changeRole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role) return;
    if (
      actorIsAdmin &&
      role === "CHAIRPERSON" &&
      !window.confirm(`Utse ${target.displayName} till ordförande?`)
    ) {
      return;
    }

    setIsSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/staff/${target.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, confirmed: role === "CHAIRPERSON" }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Rankändringen misslyckades.",
        );
        return;
      }
      router.refresh();
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteAccount() {
    if (
      !window.confirm(
        `Ta bort kontot ${target.displayName} (@${target.username}) permanent?`,
      )
    ) {
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/staff/${target.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed: true }),
      });
      if (!response.ok) {
        setMessage("Kontot kunde inte tas bort.");
        return;
      }
      router.push("/min-sida/anstallda");
      router.refresh();
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setIsSaving(false);
    }
  }

  if (choices.length === 0 && !actorIsAdmin) return null;

  return (
    <section className="profile-section staff-actions">
      <h2>Kommunens befogenheter</h2>
      {choices.length > 0 && (
        <form className="staff-role-form" onSubmit={changeRole}>
          <label htmlFor="staff-role">Ändra rank för {target.displayName}</label>
          <select
            id="staff-role"
            onChange={(event) => setRole(event.target.value as UserRole | "")}
            value={role}
          >
            <option value="">Välj rank...</option>
            {choices.map((choice) => (
              <option key={choice} value={choice}>
                {roleLabels[choice]}
              </option>
            ))}
          </select>
          <button className="secondary-submit" disabled={isSaving || !role} type="submit">
            Spara rank
          </button>
        </form>
      )}
      {actorIsAdmin && !target.isAdmin && (
        <button
          className="danger-button"
          disabled={isSaving}
          onClick={() => void deleteAccount()}
          type="button"
        >
          Ta bort konto
        </button>
      )}
      <p className="account-form-message" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
