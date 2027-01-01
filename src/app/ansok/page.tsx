import { SiteHeader } from "../site-header";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ApplicationForm } from "../application-form";
import { ApplicationView } from "../application-view";

export const instant = false;

export default async function ApplyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/logga-in");

  if (user.role !== "CITIZEN") {
    return (
      <>
        <SiteHeader />
        <main className="page-main">
          <div className="account-page-heading">
            <p className="eyebrow">Stadshuset</p>
            <h1>Jobba hos oss</h1>
          </div>
          <p className="status-note"><strong>Du är redan anställd!</strong></p>
        </main>
      </>
    );
  }

  const application = await prisma.application.findUnique({
    where: { userId: user.id },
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

  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="account-page-heading">
          <p className="eyebrow">Stadshuset</p>
          <h1>Jobba hos oss</h1>
        </div>
        {application ? (
          <ApplicationView
            applicationId={application.id}
            ambitions={application.ambitions}
            canManage={false}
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
        ) : (
          <ApplicationForm />
        )}
      </main>
    </>
  );
}
