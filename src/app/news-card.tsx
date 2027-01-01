import Image from "next/image";
import Link from "next/link";

type NewsCardProps = {
  id: string;
  title: string;
  excerpt: string;
  authorName: string;
  createdAt: Date;
  editedAt?: Date | null;
  editedByName?: string | null;
  coverImage?: {
    id: string;
    altText: string;
  } | null;
};

export function NewsCard({
  id,
  title,
  excerpt,
  authorName,
  createdAt,
  editedAt,
  editedByName,
  coverImage,
}: NewsCardProps) {
  const published = new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(createdAt);
  const edited =
    editedAt && editedByName
      ? new Intl.DateTimeFormat("sv-SE", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Europe/Stockholm",
        }).format(editedAt)
      : null;

  return (
    <Link
      className="news-preview-card"
      href={`/nyheter/${encodeURIComponent(id)}`}
    >
      {coverImage ? (
        <Image
          alt={coverImage.altText}
          className="news-preview-image"
          height={360}
          src={`/api/news/images/${coverImage.id}`}
          unoptimized
          width={640}
        />
      ) : (
        <div className="news-preview-image-placeholder" aria-hidden="true">
          S
        </div>
      )}
      <div className="news-preview-card-content">
        <p className="news-preview-meta">
          <time dateTime={createdAt.toISOString()}>{published}</time>
          <span aria-hidden="true"> · </span>
          <span>{authorName}</span>
        </p>
        {edited && (
          <p className="news-preview-edit-meta">
            Redigerad{" "}
            <time dateTime={editedAt?.toISOString()}>{edited}</time> av{" "}
            {editedByName}
          </p>
        )}
        <h3>{title}</h3>
        <p>{excerpt}</p>
      </div>
    </Link>
  );
}
