import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return Response.json({ error: "Logga in först." }, { status: 401 });
  }
  if (currentUser.role !== "GOD" || currentUser.mustChangePassword) {
    return Response.json({ error: "Du saknar behörighet." }, { status: 403 });
  }

  const requests = await prisma.passwordResetRequest.findMany({
    where: { resolvedAt: null },
    orderBy: { requestedAt: "asc" },
    select: {
      userId: true,
      requestedAt: true,
      user: { select: { username: true, displayName: true } },
    },
  });

  return Response.json(
    {
      requests: requests.map((request) => ({
        ...request,
        requestedAt: request.requestedAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
