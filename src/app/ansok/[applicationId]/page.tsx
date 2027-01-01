import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { canReviewApplications } from "@/lib/roles";
import { SiteHeader } from "../../site-header";
import { ApplicationView } from "../../application-view";

export const instant = false;

export default async function ApplicationPage({
  params,
}: PageProps<"/ansok/[applicationId]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/logga-in");
  const { applicationId } = await params;
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      userId: true,
      status: true,
      characterName: true,
      discordName: true,
      wantsToRaid: true,
      experience: true,
      ambitions: true,
      description: true,
      comments: {
        where: { isInternal: false },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          body: true,
          isInternal: true,
          createdAt: true,
          user: { select: { displayName: true } },
        },
      },
    },
  });
  if (!application) notFound();
  if (
    application.userId !== user.id &&
    !canReviewApplications(user.role, user.isAdmin)
  ) {
    redirect("/ansok");
  }

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <ApplicationView
          applicationId={application.id}
          ambitions={application.ambitions}
          canManage={canReviewApplications(user.role, user.isAdmin)}
          characterName={application.characterName}
          comments={application.comments.map((comment) => ({
            ...comment,
            createdAt: comment.createdAt.toISOString(),
          }))}
          description={application.description}
          discordName={application.discordName}
          experience={application.experience}
          status={application.status}
          wantsToRaid={application.wantsToRaid}
        />
      </main>
    </>
  );
}
