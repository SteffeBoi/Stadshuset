import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { canViewStaffDirectory, roleLabels, roleOrder } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function StaffPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/logga-in");
  if (!canViewStaffDirectory(currentUser.role, currentUser.isAdmin)) {
    redirect("/min-sida");
  }

  const users = await prisma.user.findMany({
    orderBy: { displayName: "asc" },
    take: 500,
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      avatarContentType: true,
    },
  });
  users.sort(
    (first, second) =>
      roleOrder.indexOf(first.role) - roleOrder.indexOf(second.role) ||
      first.displayName.localeCompare(second.displayName, "sv"),
  );

  return (
    <>
      <div className="account-page-heading">
        <p className="eyebrow">Stadshusets konton</p>
        <h1>Folkbokföring</h1>
        <p>Registrerade konton och deras plats i kommunen.</p>
      </div>
      <div className="staff-list">
        {users.map((user) => {
          const href =
            user.id === currentUser.id
              ? "/min-sida"
              : `/min-sida/anstallda/${encodeURIComponent(user.username)}`;
          return (
            <Link className="staff-card" href={href} key={user.id}>
              {user.avatarContentType ? (
                <span
                  aria-hidden="true"
                  className="staff-avatar"
                  style={{
                    backgroundImage: `url("/api/profiles/${encodeURIComponent(user.username)}/avatar")`,
                  }}
                />
              ) : (
                <span className="staff-avatar staff-avatar-placeholder" aria-hidden="true">
                  {user.displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="staff-card-copy">
                <strong>{user.displayName}</strong>
                <span>@{user.username}</span>
              </span>
              <span className="staff-role">{roleLabels[user.role]}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
