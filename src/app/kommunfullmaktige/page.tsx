import { prisma } from "@/lib/prisma";
import { SiteHeader } from "../site-header";
import { StaffDirectory } from "../staff-directory";

export const instant = false;

export default async function CouncilPage() {
  const members = await prisma.user.findMany({
    where: {
      role: { in: ["CHAIRPERSON", "VICE_CHAIRPERSON", "COUNCIL_MEMBER"] },
    },
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      avatarContentType: true,
    },
  });

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="account-page-heading">
          <p className="eyebrow">Stadshusets representanter</p>
          <h1>Kommunfullmäktige</h1>
          <p>Ordförande, vice ordförande och ledamöter.</p>
        </div>
        {members.length > 0 ? (
          <StaffDirectory
            getHref={(member) =>
              `/profiler/${encodeURIComponent(member.username)}`
            }
            users={members}
          />
        ) : (
          <p className="profile-muted">Inga ledamöter är registrerade ännu.</p>
        )}
      </main>
    </>
  );
}
