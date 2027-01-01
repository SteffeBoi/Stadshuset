import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PasswordResetQueue } from "../../password-reset-queue";
import { canReviewApplications } from "@/lib/roles";
import Link from "next/link";
import { applicationStatusLabels } from "@/lib/application-status";

export const instant = false;

export default async function HelpPeoplePage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/logga-in");
  if (!canReviewApplications(currentUser.role, currentUser.isAdmin)) {
    redirect("/min-sida");
  }

  const [requests, applications] = await Promise.all([
    currentUser.isAdmin
      ? prisma.passwordResetRequest.findMany({
          where: { resolvedAt: null },
          orderBy: { requestedAt: "asc" },
          select: {
            userId: true,
            requestedAt: true,
            user: { select: { username: true, displayName: true } },
          },
        })
      : [],
    prisma.application.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        createdAt: true,
        user: { select: { displayName: true, username: true } },
      },
    }),
  ]);
  const statusOrder = ["SUBMITTED", "NEEDS_INFO", "APPROVED", "REJECTED"] as const;

  return (
    <>
      <div className="account-page-heading">
        <p className="eyebrow">Administratörsverktyg</p>
        <h1>Hjälp folket</h1>
        <p>Här samlas ärenden och uppgifter som behöver administratörens hjälp.</p>
      </div>
      {currentUser.isAdmin && (
        <section className="profile-section">
          <h2>Lösenordsbegäranden</h2>
          <PasswordResetQueue
            initialRequests={requests.map((request) => ({
              ...request,
              requestedAt: request.requestedAt.toISOString(),
            }))}
          />
        </section>
      )}
      <section className="profile-section">
        <h2>Ansökningar</h2>
        {statusOrder.map((status) => {
          const matching = applications.filter((application) => application.status === status);
          if (matching.length === 0) return null;
          return (
            <div className="application-status-group" key={status}>
              <h3>{applicationStatusLabels[status]}</h3>
              <div className="application-list">
                {matching.map((application) => (
                  <Link
                    className="application-list-item"
                    href={`/min-sida/hjalp-folket/ansokningar/${application.id}`}
                    key={application.id}
                  >
                    <strong>{application.user.displayName}</strong>
                    <span>@{application.user.username}</span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}
