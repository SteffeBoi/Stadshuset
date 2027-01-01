import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { roleLabels } from "@/lib/roles";
import { SiteHeader } from "../../site-header";

export const instant = false;

export default async function PublicProfilePage({
  params,
}: PageProps<"/profiler/[username]">) {
  await connection();
  const { username } = await params;
  const profile = await prisma.user.findUnique({
    where: { username },
    select: {
      username: true,
      displayName: true,
      role: true,
      isAdmin: true,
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

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <Link className="news-back-link" href="/kommunfullmaktige">
          ← Till kommunfullmäktige
        </Link>
        <section className="profile-card public-profile-card">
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
              <p className="profile-rank">
                {profile.isAdmin ? "Administratör" : roleLabels[profile.role]}
              </p>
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
        </section>
      </main>
    </>
  );
}
