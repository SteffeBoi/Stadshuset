import sharp from "sharp";
import { getCurrentUser } from "@/lib/session";
import { isSameOrigin } from "@/lib/account-security";
import { prisma } from "@/lib/prisma";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_INPUT_PIXELS = 16_000_000;
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);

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

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES + 32_768) {
    return Response.json({ error: "Bilden får vara högst 5 MB." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Bilden kunde inte läsas." }, { status: 400 });
  }
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return Response.json(
      { error: "Välj en bild som är mindre än 5 MB." },
      { status: 400 },
    );
  }

  let avatarData: Uint8Array<ArrayBuffer>;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const image = sharp(input, {
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: "error",
    });
    const metadata = await image.metadata();
    if (!metadata.format || !ACCEPTED_FORMATS.has(metadata.format)) {
      return Response.json(
        { error: "Bilden måste vara JPEG, PNG eller WebP." },
        { status: 415 },
      );
    }

    avatarData = Uint8Array.from(
      await image
        .rotate()
        .resize(512, 512, { fit: "cover", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer(),
    );
  } catch {
    return Response.json(
      { error: "Filen är inte en giltig bild." },
      { status: 415 },
    );
  }

  await prisma.user.update({
    where: { id: currentUser.id },
    data: {
      avatarData,
      avatarContentType: "image/webp",
    },
  });

  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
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

  await prisma.user.update({
    where: { id: currentUser.id },
    data: { avatarData: null, avatarContentType: null },
  });
  return Response.json({ ok: true });
}
