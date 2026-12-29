import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";

const MAX_BIO_CHARACTERS = 5_000;

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return Response.json({ error: "Logga in först." }, { status: 401 });
  }
  if (currentUser.mustChangePassword) {
    return Response.json(
      { error: "Byt lösenord innan du ändrar profilen." },
      { status: 403 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Formuläret kunde inte läsas." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("displayName" in payload) ||
    !("bio" in payload) ||
    typeof payload.displayName !== "string" ||
    typeof payload.bio !== "string"
  ) {
    return Response.json({ error: "Fyll i namn och beskrivning." }, { status: 400 });
  }

  const displayName = payload.displayName.trim().replace(/\s+/g, " ");
  const displayNameKey = displayName.normalize("NFKC").toLowerCase();
  const bio = payload.bio.trim();
  const wordCount = bio.length === 0 ? 0 : bio.split(/\s+/u).length;
  if (displayName.length < 2 || displayName.length > 40) {
    return Response.json(
      { error: "Namnet måste vara 2–40 tecken." },
      { status: 400 },
    );
  }
  if (bio.length > MAX_BIO_CHARACTERS || wordCount > 300) {
    return Response.json(
      { error: "Beskrivningen får vara högst 300 ord." },
      { status: 400 },
    );
  }

  try {
    await prisma.user.update({
      where: { id: currentUser.id },
      data: { displayName, displayNameKey, bio },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return Response.json(
        { error: "Det visningsnamnet används redan." },
        { status: 409 },
      );
    }
    throw error;
  }

  return Response.json({ displayName, bio });
}
