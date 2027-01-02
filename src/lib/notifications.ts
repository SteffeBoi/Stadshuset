import type { Prisma, UserRole } from "@prisma/client";
import { roleLabels } from "./roles";

export function getReadNotificationCutoff() {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

export async function notifyAdminsOfPasswordReset(
  transaction: Prisma.TransactionClient,
  resetRequest: {
    id: string;
    requestedAt: Date;
    user: { username: string; displayName: string };
  },
) {
  const admins = await transaction.user.findMany({
    where: { isAdmin: true },
    select: { id: true },
  });
  if (admins.length === 0) return;

  const requestKey = `${resetRequest.id}:${resetRequest.requestedAt.getTime()}`;
  await transaction.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      type: "PASSWORD_RESET",
      title: `${resetRequest.user.displayName} behöver hjälp med lösenordsåterställning.`,
      href: `/min-sida/anstallda/${encodeURIComponent(resetRequest.user.username)}`,
      sourceKey: `password-reset:${requestKey}:${admin.id}`,
    })),
    skipDuplicates: true,
  });
}

export async function notifyRoleChange(
  transaction: Prisma.TransactionClient,
  userId: string,
  newRole: UserRole,
  kind: "PROMOTION" | "DEMOTION",
  sourceKey: string,
) {
  const title =
    kind === "PROMOTION"
      ? `Du har blivit befodrad till ${roleLabels[newRole]}!`
      : `Du har blivit alternativ-befodrad till ${roleLabels[newRole]}!`;

  await transaction.notification.create({
    data: {
      userId,
      type: kind,
      title,
      href: "",
      sourceKey,
    },
  });
}

export async function notifyNewApplication(
  transaction: Prisma.TransactionClient,
  applicationId: string,
) {
  const recipients = await transaction.user.findMany({
    where: {
      OR: [
        { isAdmin: true },
        {
          role: {
            in: ["CHAIRPERSON", "VICE_CHAIRPERSON", "COUNCIL_MEMBER"],
          },
        },
      ],
    },
    select: { id: true },
  });

  await transaction.notification.createMany({
    data: recipients.map((recipient) => ({
      userId: recipient.id,
      type: "APPLICATION_NEW",
      title: "Det finns en ny ansökan att titta på.",
      href: `/min-sida/hjalp-folket/ansokningar/${applicationId}`,
      sourceKey: `application-new:${applicationId}:${recipient.id}`,
    })),
    skipDuplicates: true,
  });
}

export async function notifyApplicationComment(
  transaction: Prisma.TransactionClient,
  userId: string,
  applicationId: string,
  sourceKey: string,
) {
  await transaction.notification.create({
    data: {
      userId,
      type: "APPLICATION_COMMENT",
      title: "En ny kommentar finns på din ansökan",
      href: `/ansok/${applicationId}`,
      sourceKey,
    },
  });
}

export async function notifyApplicationStatus(
  transaction: Prisma.TransactionClient,
  userId: string,
  applicationId: string,
  statusLabel: string,
  sourceKey: string,
) {
  await transaction.notification.create({
    data: {
      userId,
      type: "APPLICATION_STATUS",
      title: `Din ansökan har fått status ${statusLabel}.`,
      href: `/ansok/${applicationId}`,
      sourceKey,
    },
  });
}
