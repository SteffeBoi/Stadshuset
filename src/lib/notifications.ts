import type { Prisma, UserRole } from "@prisma/client";
import { roleLabels } from "./roles";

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
