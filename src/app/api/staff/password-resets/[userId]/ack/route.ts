import { isSameOrigin } from "@/lib/account-security";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/staff/password-resets/[userId]/ack">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return Response.json({ error: "Logga in först." }, { status: 401 });
  }
  if (currentUser.role !== "GOD" || currentUser.mustChangePassword) {
    return Response.json({ error: "Du saknar behörighet." }, { status: 403 });
  }

  const { userId } = await params;
  const result = await prisma.passwordResetRequest.updateMany({
    where: { userId, resolvedAt: null },
    data: { resolvedAt: new Date() },
  });
  if (result.count === 0) {
    return Response.json(
      { error: "Begäran har redan hanterats." },
      { status: 409 },
    );
  }

  return Response.json({ ok: true });
}
