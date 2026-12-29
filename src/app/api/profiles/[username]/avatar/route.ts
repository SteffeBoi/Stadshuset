import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/profiles/[username]/avatar">,
) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.mustChangePassword) {
    return new Response(null, { status: 401 });
  }

  const { username } = await params;
  const profile = await prisma.user.findUnique({
    where: { username },
    select: { avatarData: true, avatarContentType: true },
  });
  if (!profile?.avatarData || !profile.avatarContentType) {
    return new Response(null, { status: 404 });
  }

  return new Response(profile.avatarData, {
    headers: {
      "Content-Type": profile.avatarContentType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
