import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password.mjs";

const username = process.env.INITIAL_GOD_USERNAME?.trim().toLowerCase();
const password = process.env.INITIAL_GOD_PASSWORD;

if (!username || !/^[a-z0-9][a-z0-9_.-]{2,23}$/.test(username)) {
  throw new Error("Provide a valid INITIAL_GOD_USERNAME.");
}
if (!password || password.length < 12 || password.length > 128) {
  throw new Error("INITIAL_GOD_PASSWORD must contain 12–128 characters.");
}

const prisma = new PrismaClient();

try {
  await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT 1 FROM pg_advisory_xact_lock(1868351330::bigint)
    `;

    const existingGod = await transaction.user.findFirst({
      where: { role: "GOD" },
      select: { id: true },
    });
    if (existingGod) {
      throw new Error("A God account already exists; bootstrap is one-time.");
    }

    await transaction.user.create({
      data: {
        username,
        displayName: username,
        displayNameKey: username,
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        role: "GOD",
      },
    });
  });

  console.log("The initial God account was created. Change its password after login.");
} finally {
  await prisma.$disconnect();
}
