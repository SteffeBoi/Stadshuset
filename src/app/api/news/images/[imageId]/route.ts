import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/news/images/[imageId]">,
) {
  const { imageId } = await params;
  const image = await prisma.newsImage.findUnique({
    where: { id: imageId },
    select: { data: true, contentType: true },
  });
  if (!image) return new Response(null, { status: 404 });

  return new Response(image.data, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
