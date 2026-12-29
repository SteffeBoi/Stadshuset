import { isSameOrigin } from "@/lib/account-security";
import { deleteCurrentSession } from "@/lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  await deleteCurrentSession();
  return Response.json({ redirectTo: "/" });
}
