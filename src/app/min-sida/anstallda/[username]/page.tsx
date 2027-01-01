import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import { getCurrentUser } from "@/lib/session";
import { canViewStaffDirectory, roleLabels } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import {
  AdminSetting,
  CommentBlockSetting,
  StaffActions,
} from "../../../staff-actions";

export const instant = false;

export default async function StaffProfilePage({
  params,
}: PageProps<"/min-sida/anstallda/[username]">) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/logga-in");
  if (!canViewStaffDirectory(currentUser.role, currentUser.isAdmin)) {
    redirect("/min-sida");
  }
  const { username } = await params;
  const profile = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      isAdmin: true,
      commentBlocked: true,
      bio: true,
      avatarData: true,
      updatedAt: true,
      characters: {
        orderBy: { name: "asc" },
        select: { id: true, name: true, class: true },
      },
    },
  });
  if (!profile) notFound();
  if (profile.id === currentUser.id) redirect("/min-sida");

  return (
    <>
      <div className="profile-card-heading">
        {profile.avatarData ? (
          <Image
            alt=""
            className="profile-avatar"
            height={128}
            src={`/api/profiles/${encodeURIComponent(profile.username)}/avatar?v=${profile.updatedAt.getTime()}`}
            unoptimized
            width={128}
          />
        ) : (
          <span className="profile-avatar profile-avatar-placeholder" aria-hidden="true">
            {profile.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <p className="eyebrow">@{profile.username}</p>
          <h1>{profile.displayName}</h1>
          <p className="profile-rank">{roleLabels[profile.role]}</p>
        </div>
      </div>
      <section className="profile-section">
        <h2>Om mig</h2>
        <p className="profile-bio">
          {profile.bio || "Ingen beskrivning har lagts till ännu."}
        </p>
      </section>
      <section className="profile-section">
        <h2>Karaktärer</h2>
        {profile.characters.length === 0 ? (
          <p className="profile-muted">Inga karaktärer tillagda.</p>
        ) : (
          <ul className="character-list">
            {profile.characters.map((character) => (
              <li key={character.id}>
                <strong>{character.name}</strong>
                <span>{character.class.replaceAll("_", " ")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <AdminSetting
        canManage={currentUser.isAdmin}
        isAdmin={profile.isAdmin}
        userId={profile.id}
      />
      <CommentBlockSetting
        actorIsAdmin={currentUser.isAdmin}
        actorRole={currentUser.role}
        initialBlocked={profile.commentBlocked}
        userId={profile.id}
      />
      {currentUser.role !== "CITIZEN" || currentUser.isAdmin ? (
        <StaffActions
          actorIsAdmin={currentUser.isAdmin}
          actorRole={currentUser.role}
          target={{
            id: profile.id,
            username: profile.username,
            displayName: profile.displayName,
            role: profile.role,
            isAdmin: profile.isAdmin,
          }}
        />
      ) : null}
    </>
  );
}
