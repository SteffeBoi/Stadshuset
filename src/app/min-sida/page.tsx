import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ProfileEditor } from "../profile-editor";
import { MayorSuccession } from "../mayor-succession";
import Link from "next/link";

export const instant = false;

export default async function MyPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) notFound();

  const user = await prisma.user.findUnique({
    where: { id: currentUser.id },
    select: {
      username: true,
      displayName: true,
      bio: true,
      avatarData: true,
      updatedAt: true,
      characters: {
        orderBy: { name: "asc" },
        select: { id: true, name: true, class: true },
      },
    },
  });
  if (!user) notFound();

  const candidates =
    currentUser.role === "MAYOR"
      ? await prisma.user.findMany({
          where: {
            id: { not: currentUser.id },
            role: { in: ["VICE_MAYOR", "OFFICER", "MEMBER"] },
          },
          orderBy: { displayName: "asc" },
          select: { id: true, username: true, displayName: true },
        })
      : [];

  return (
    <>
      <div className="account-page-heading">
        <p className="eyebrow">Ditt konto</p>
        <h1>Min sida</h1>
      </div>
      <ProfileEditor
        avatarUrl={
          user.avatarData
            ? `/api/profiles/${encodeURIComponent(user.username)}/avatar?v=${user.updatedAt.getTime()}`
            : null
        }
        bio={user.bio ?? ""}
        characters={user.characters}
        displayName={user.displayName}
        username={user.username}
      />
      <p className="account-password-link">
        <Link href="/byt-losenord">Byt lösenord</Link>
      </p>
      {currentUser.role === "MAYOR" && (
        <MayorSuccession candidates={candidates} />
      )}
    </>
  );
}
