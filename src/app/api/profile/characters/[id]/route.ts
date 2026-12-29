import { CharacterClass, Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/session";
import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";

const validClasses = Object.values(CharacterClass);

function isCharacterClass(value: string): value is CharacterClass {
  return validClasses.some((characterClass) => characterClass === value);
}

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/profile/characters/[id]">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.mustChangePassword) {
    return Response.json({ error: "Logga in och byt lösenord först." }, { status: 401 });
  }

  const { id } = await params;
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
    const result = await prisma.character.updateMany({
      where: { id, userId: currentUser.id },
      data: { name, class: payload.class },
    });
    if (result.count === 0) {
      return Response.json({ error: "Karaktären hittades inte." }, { status: 404 });
    }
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

  return Response.json({ ok: true });
}

export async function DELETE(
  request: Request,
  { params }: RouteContext<"/api/profile/characters/[id]">,
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.mustChangePassword) {
    return Response.json({ error: "Logga in och byt lösenord först." }, { status: 401 });
  }

  const { id } = await params;
  const result = await prisma.character.deleteMany({
    where: { id, userId: currentUser.id },
  });
  if (result.count === 0) {
    return Response.json({ error: "Karaktären hittades inte." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
