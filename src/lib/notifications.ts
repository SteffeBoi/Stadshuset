import type { Prisma } from "@prisma/client";

export async function notifyAdminsOfPasswordReset(
  transaction: Prisma.TransactionClient,
  resetRequest: { id: string; requestedAt: Date },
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
      title: "Hjälp med lösenord",
      href: "/min-sida/hjalp-folket",
      sourceKey: `password-reset:${requestKey}:${admin.id}`,
    })),
    skipDuplicates: true,
  });
}
