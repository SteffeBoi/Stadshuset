import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ProfileEditor } from "../profile-editor";
import { ChairpersonSuccession } from "../chairperson-succession";
import { AdminSetting } from "../staff-actions";
import { canActAsChairperson } from "@/lib/roles";
import Link from "next/link";

export const instant = false;

export default async function MyPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) notFound();

  const user = await prisma.user.findUnique({
    where: { id: currentUser.id },
    select: {
      username: true,
      isAdmin: true,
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

  const canManageSuccession = canActAsChairperson(
    currentUser.role,
    currentUser.isAdmin,
  );
  const candidates =
    canManageSuccession
      ? await prisma.user.findMany({
          where: {
            id: { not: currentUser.id },
            role: {
              in: [
                "VICE_CHAIRPERSON",
                "COUNCIL_MEMBER",
                "ALTERNATE",
                "EMPLOYEE",
                "CITIZEN",
              ],
            },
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
      <AdminSetting
        canManage={false}
        isAdmin={user.isAdmin}
        userId={currentUser.id}
      />
      <p className="account-password-link">
        <Link href="/byt-losenord">Byt lösenord</Link>
      </p>
      {canManageSuccession && (
        <ChairpersonSuccession candidates={candidates} />
      )}
    </>
  );
}
