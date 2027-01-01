import Link from "next/link";
import type { UserRole } from "@prisma/client";
import { roleLabels, roleOrder } from "@/lib/roles";

export type StaffDirectoryUser = {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  avatarContentType: string | null;
};

export function StaffDirectory({
  users,
  getHref,
}: {
  users: StaffDirectoryUser[];
  getHref: (user: StaffDirectoryUser) => string;
}) {
  const sortedUsers = [...users].sort(
    (first, second) =>
      roleOrder.indexOf(first.role) - roleOrder.indexOf(second.role) ||
      first.displayName.localeCompare(second.displayName, "sv"),
  );

  return (
    <div className="staff-list">
      {sortedUsers.map((user) => (
        <Link className="staff-card" href={getHref(user)} key={user.id}>
          {user.avatarContentType ? (
            <span
              aria-hidden="true"
              className="staff-avatar"
              style={{
                backgroundImage: `url("/api/profiles/${encodeURIComponent(user.username)}/avatar")`,
              }}
            />
          ) : (
            <span
              aria-hidden="true"
              className="staff-avatar staff-avatar-placeholder"
            >
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="staff-card-copy">
            <strong>{user.displayName}</strong>
            <span>@{user.username}</span>
          </span>
          <span className="staff-role">{roleLabels[user.role]}</span>
        </Link>
      ))}
    </div>
  );
}
