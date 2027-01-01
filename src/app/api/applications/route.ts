import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { notifyNewApplication } from "@/lib/notifications";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (user.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }
  if (user.role !== "CITIZEN") {
    return Response.json({ error: "Du är redan anställd." }, { status: 409 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Ansökan kunde inte läsas." }, { status: 400 });
  }
  if (typeof payload !== "object" || payload === null) {
    return Response.json({ error: "Fyll i alla uppgifter." }, { status: 400 });
  }
  const getText = (key: string) =>
    key in payload && typeof payload[key as keyof typeof payload] === "string"
      ? (payload[key as keyof typeof payload] as string).trim()
      : "";
  const characterName = getText("characterName");
  const discordName = getText("discordName");
  const wantsToRaid =
    "wantsToRaid" in payload && typeof payload.wantsToRaid === "boolean"
      ? payload.wantsToRaid
      : null;
  const experience = getText("experience");
  const ambitions = getText("ambitions");
  const description = getText("description");

  if (
    !characterName ||
    characterName.length > 48 ||
    !discordName ||
    discordName.length > 48 ||
    wantsToRaid === null ||
    !description ||
    (wantsToRaid && (!experience || !ambitions))
  ) {
    return Response.json({ error: "Fyll i alla obligatoriska uppgifter." }, { status: 400 });
  }

  const existing = await prisma.application.findUnique({ where: { userId: user.id } });
  if (existing) {
    return Response.json({ error: "Du har redan skickat en ansökan." }, { status: 409 });
  }

  const application = await prisma.$transaction(async (transaction) => {
    const created = await transaction.application.create({
      data: {
        userId: user.id,
        characterName,
        discordName,
        wantsToRaid,
        experience: wantsToRaid ? experience : "",
        ambitions: wantsToRaid ? ambitions : "",
        description,
      },
    });
    await notifyNewApplication(transaction, created.id);
    return created;
  });

  return Response.json({ id: application.id }, { status: 201 });
}
