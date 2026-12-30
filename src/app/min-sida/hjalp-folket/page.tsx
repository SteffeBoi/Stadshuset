import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PasswordResetQueue } from "../../password-reset-queue";

export const instant = false;

export default async function HelpPeoplePage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/logga-in");
  if (!currentUser.isAdmin) redirect("/min-sida");

  const requests = await prisma.passwordResetRequest.findMany({
    where: { resolvedAt: null },
    orderBy: { requestedAt: "asc" },
    select: {
      userId: true,
      requestedAt: true,
      user: { select: { username: true, displayName: true } },
    },
  });

  return (
    <>
      <div className="account-page-heading">
        <p className="eyebrow">Administratörsverktyg</p>
        <h1>Hjälp folket</h1>
        <p>Väntande lösenordsbegäranden i den ordning de kom in.</p>
      </div>
      <PasswordResetQueue
        initialRequests={requests.map((request) => ({
          ...request,
          requestedAt: request.requestedAt.toISOString(),
        }))}
      />
    </>
  );
}
