import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { canReviewApplications } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { ApplicationView } from "../../../../application-view";

export const instant = false;

export default async function ApplicationReviewPage({
  params,
}: PageProps<"/min-sida/hjalp-folket/ansokningar/[applicationId]">) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/logga-in");
  if (!canReviewApplications(currentUser.role, currentUser.isAdmin)) {
    redirect("/min-sida");
  }
  const { applicationId } = await params;
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      status: true,
      characterName: true,
      discordName: true,
      wantsToRaid: true,
      experience: true,
      ambitions: true,
      description: true,
      comments: {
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

  return (
    <ApplicationView
      applicationId={application.id}
      ambitions={application.ambitions}
      canManage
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
  );
}
