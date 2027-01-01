import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { isSameOrigin } from "@/lib/account-security";
import { canPublishNews } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const MAX_TITLE_LENGTH = 120;
const MAX_EXCERPT_LENGTH = 320;
const MAX_BODY_LENGTH = 20_000;
const MAX_IMAGE_COUNT = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_IMAGE_COUNT * MAX_IMAGE_BYTES + 65_536;
const MAX_INPUT_PIXELS = 20_000_000;
const IMAGE_REFERENCE = /!\[([^\]]*)\]\(upload-image:([0-9a-f-]{36})\)/gi;
const IMAGE_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Ogiltig förfrågan." }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) return Response.json({ error: "Logga in först." }, { status: 401 });
  if (actor.mustChangePassword) {
    return Response.json({ error: "Byt lösenord först." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Bilderna är för stora." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Artikeln kunde inte läsas." }, { status: 400 });
  }

  const titleValue = formData.get("title");
  const excerptValue = formData.get("excerpt");
  const bodyValue = formData.get("body");
  const coverTokenValue = formData.get("coverToken");
  if (
    typeof titleValue !== "string" ||
    typeof excerptValue !== "string" ||
    typeof bodyValue !== "string" ||
    typeof coverTokenValue !== "string"
  ) {
    return Response.json({ error: "Fyll i artikelns alla fält." }, { status: 400 });
  }

  const title = titleValue.trim();
  const excerpt = excerptValue.trim();
  const body = bodyValue.trim();
  if (
    title.length === 0 ||
    title.length > MAX_TITLE_LENGTH ||
    excerpt.length === 0 ||
    excerpt.length > MAX_EXCERPT_LENGTH ||
    body.length === 0 ||
    body.length > MAX_BODY_LENGTH
  ) {
    return Response.json(
      { error: "Kontrollera artikelns längd och att alla fält är ifyllda." },
      { status: 400 },
    );
  }

  const uploadedFiles = new Map<string, File>();
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("image:")) continue;
    const token = key.slice("image:".length);
    const normalizedToken = token.toLowerCase();
    if (
      !IMAGE_TOKEN.test(token) ||
      !(value instanceof File) ||
      uploadedFiles.has(normalizedToken)
    ) {
      return Response.json({ error: "En uppladdad bild kunde inte läsas." }, { status: 400 });
    }
    if (value.size === 0 || value.size > MAX_IMAGE_BYTES) {
      return Response.json({ error: "Varje bild får vara högst 5 MB." }, { status: 413 });
    }
    uploadedFiles.set(normalizedToken, value);
  }
  if (uploadedFiles.size > MAX_IMAGE_COUNT) {
    return Response.json({ error: "Du kan lägga till högst fem bilder." }, { status: 400 });
  }

  const coverToken = coverTokenValue.toLowerCase();
  if (
    (uploadedFiles.size > 0 && !coverToken) ||
    (coverToken &&
      (!IMAGE_TOKEN.test(coverToken) || !uploadedFiles.has(coverToken)))
  ) {
    return Response.json({ error: "Välj en giltig huvudbild." }, { status: 400 });
  }

  const imageReferences = Array.from(body.matchAll(IMAGE_REFERENCE));
  const referencedTokens = new Set(imageReferences.map((match) => match[2].toLowerCase()));
  const expectedTokens = new Set(uploadedFiles.keys());
  if (coverToken) expectedTokens.delete(coverToken);
  if (
    referencedTokens.size !== expectedTokens.size ||
    [...referencedTokens].some((token) => !expectedTokens.has(token))
  ) {
    return Response.json(
      { error: "Kontrollera att bilderna i artikeltexten och huvudbilden är valda." },
      { status: 400 },
    );
  }

  const currentActor = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { role: true, isAdmin: true, mustChangePassword: true, displayName: true },
  });
  if (
    !currentActor ||
    currentActor.mustChangePassword ||
    !canPublishNews(currentActor.role, currentActor.isAdmin)
  ) {
    return Response.json({ error: "Du saknar behörighet att publicera nyheter." }, { status: 403 });
  }

  const images: {
    id: string;
    token: string;
    data: Uint8Array<ArrayBuffer>;
    altText: string;
  }[] = [];
  for (const [token, file] of uploadedFiles) {
    const altText = formData.get(`alt:${token}`);
    if (typeof altText !== "string" || altText.length > 240) {
      return Response.json({ error: "Bildtexten får vara högst 240 tecken." }, { status: 400 });
    }

    try {
      const input = Buffer.from(await file.arrayBuffer());
      const image = sharp(input, {
        limitInputPixels: MAX_INPUT_PIXELS,
        failOn: "error",
      });
      const metadata = await image.metadata();
      if (!metadata.format || !ACCEPTED_FORMATS.has(metadata.format)) {
        return Response.json(
          { error: "Bilderna måste vara JPEG, PNG eller WebP." },
          { status: 415 },
        );
      }

      images.push({
        id: randomUUID(),
        token,
        data: Uint8Array.from(
          await image
            .rotate()
            .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer(),
        ),
        altText,
      });
    } catch {
      return Response.json(
        { error: "En fil är inte en giltig bild." },
        { status: 415 },
      );
    }
  }

  const imageIds = new Map(images.map((image) => [image.token, image.id]));
  const articleBody = body.replace(
    IMAGE_REFERENCE,
    (_match, alt: string, token: string) => {
      const imageId = imageIds.get(token.toLowerCase());
      return imageId ? `![${alt}](/api/news/images/${imageId})` : "";
    },
  );
  if (articleBody.includes("upload-image:")) {
    return Response.json({ error: "En bildreferens är ogiltig." }, { status: 400 });
  }
  const coverImageId = coverToken ? imageIds.get(coverToken) : undefined;
  if (images.length > 0 && !coverImageId) {
    return Response.json({ error: "Välj en giltig huvudbild." }, { status: 400 });
  }

  const article = await prisma.$transaction(async (transaction) => {
    const createdArticle = await transaction.newsArticle.create({
      data: {
        title,
        excerpt,
        body: articleBody,
        authorName: currentActor.displayName,
        authorUserId: actor.id,
      },
      select: { id: true },
    });

    if (images.length > 0) {
      await transaction.newsImage.createMany({
        data: images.map((image) => ({
          id: image.id,
          articleId: createdArticle.id,
          data: image.data,
          contentType: "image/webp",
          altText: image.altText,
        })),
      });
      if (coverImageId) {
        await transaction.newsArticle.update({
          where: { id: createdArticle.id },
          data: { coverImage: { connect: { id: coverImageId } } },
        });
      }
    }

    return createdArticle;
  });

  return Response.json(article, {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}
