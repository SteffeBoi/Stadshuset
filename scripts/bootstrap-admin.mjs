import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password.mjs";

const username = process.env.INITIAL_ADMIN_USERNAME?.trim().toLowerCase();
const password = process.env.INITIAL_ADMIN_PASSWORD;

if (!username || !/^[a-z0-9][a-z0-9_.-]{2,23}$/.test(username)) {
  throw new Error("Provide a valid INITIAL_ADMIN_USERNAME.");
}
if (!password || password.length < 6 || password.length > 128) {
  throw new Error("INITIAL_ADMIN_PASSWORD must contain 6–128 characters.");
}

const prisma = new PrismaClient();

try {
  await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT 1 FROM pg_advisory_xact_lock(1868351330::bigint)
    `;

    const existingAdmin = await transaction.user.findFirst({
      where: { isAdmin: true },
      select: { id: true },
    });
    if (existingAdmin) {
      throw new Error("An administrator already exists; bootstrap is one-time.");
    }

    await transaction.user.create({
      data: {
        username,
        displayName: username,
        displayNameKey: username,
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        role: "EMPLOYEE",
        isAdmin: true,
      },
    });
  });

  console.log("The initial administrator account was created. Change its password after login.");
} finally {
  await prisma.$disconnect();
}
