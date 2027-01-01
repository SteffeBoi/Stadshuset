import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { canViewStaffDirectory } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { StaffDirectory } from "../../staff-directory";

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
  return (
    <>
      <div className="account-page-heading">
        <p className="eyebrow">Stadshusets konton</p>
        <h1>Folkbokföring</h1>
        <p>Registrerade konton och deras plats i kommunen.</p>
      </div>
      <StaffDirectory
        getHref={(user) =>
          user.id === currentUser.id
            ? "/min-sida"
            : `/min-sida/anstallda/${encodeURIComponent(user.username)}`
        }
        users={users}
      />
    </>
  );
}
