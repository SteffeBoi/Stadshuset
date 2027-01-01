import Image from "next/image";
import Link from "next/link";

type NewsCardProps = {
  id: string;
  title: string;
  excerpt: string;
  authorName: string;
  createdAt: Date;
  coverImage?: {
    id: string;
    altText: string;
  } | null;
  likeCount?: number;
  commentCount?: number;
};

export function NewsCard({
  id,
  title,
  excerpt,
  authorName,
  createdAt,
  coverImage,
  likeCount = 0,
  commentCount = 0,
}: NewsCardProps) {
  const published = new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(createdAt);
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
        <h3>{title}</h3>
        <p>{excerpt}</p>
        <div className="news-preview-counts" aria-label={`${likeCount} gillningar, ${commentCount} kommentarer`}>
          <span title={`${likeCount} gillningar`}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M7.5 10v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3.5Zm2 9h7.2a2 2 0 0 0 1.9-1.4l2-6A2 2 0 0 0 18.7 9H14l.6-3.2A2.2 2.2 0 0 0 12.4 3L9.5 10v9Z" />
            </svg>
            {likeCount}
          </span>
          <span title={`${commentCount} kommentarer`}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            </svg>
            {commentCount}
          </span>
        </div>
      </div>
    </Link>
  );
}
