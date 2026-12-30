import { prisma } from "@/lib/prisma";
import { roleLabels, roleOrder } from "@/lib/roles";
import { SiteHeader } from "../site-header";

export const instant = false;

export default async function CouncilPage() {
  const members = await prisma.user.findMany({
    where: {
      role: { in: ["CHAIRPERSON", "VICE_CHAIRPERSON", "COUNCIL_MEMBER"] },
    },
    select: { id: true, displayName: true, role: true },
  });
  members.sort(
    (first, second) =>
      roleOrder.indexOf(first.role) - roleOrder.indexOf(second.role) ||
      first.displayName.localeCompare(second.displayName, "sv"),
  );

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="account-page-heading">
          <p className="eyebrow">Stadshusets representanter</p>
          <h1>Kommunfullmäktige</h1>
          <p>Ordförande, vice ordförande och ledamöter.</p>
        </div>
        <div className="staff-list">
          {members.map((member) => (
            <article className="staff-card" key={member.id}>
              <span
                aria-hidden="true"
                className="staff-avatar staff-avatar-placeholder"
              >
                {member.displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="staff-card-copy">
                <strong>{member.displayName}</strong>
              </span>
              <span className="staff-role">{roleLabels[member.role]}</span>
            </article>
          ))}
          {members.length === 0 && (
            <p className="profile-muted">Inga ledamöter är registrerade ännu.</p>
          )}
        </div>
      </main>
    </>
  );
}
