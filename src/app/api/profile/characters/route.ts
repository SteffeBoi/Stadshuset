import { CharacterClass, Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";

const validClasses = Object.values(CharacterClass);

function isCharacterClass(value: string): value is CharacterClass {
  return validClasses.some((characterClass) => characterClass === value);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return Response.json({ error: "Logga in först." }, { status: 401 });
  }
  if (currentUser.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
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
    !("name" in payload) ||
    !("class" in payload) ||
    typeof payload.name !== "string" ||
    typeof payload.class !== "string"
  ) {
    return Response.json({ error: "Fyll i namn och klass." }, { status: 400 });
  }

  const name = payload.name.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 48 || !isCharacterClass(payload.class)) {
    return Response.json(
      { error: "Ange ett giltigt karaktärsnamn och en klass." },
      { status: 400 },
    );
  }

  try {
    const character = await prisma.character.create({
      data: { userId: currentUser.id, name, class: payload.class },
      select: { id: true, name: true, class: true },
    });
    return Response.json(character, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return Response.json(
        { error: "Du har redan en karaktär med det namnet." },
        { status: 409 },
      );
    }
    throw error;
  }
}
