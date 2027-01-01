"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { UserRole } from "@prisma/client";

export type NewsCommentData = {
  id: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  parentId: string | null;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarContentType: string | null;
    updatedAt: string;
  };
};

type Props = {
  articleId: string;
  currentUserId: string | null;
  currentUserName: string | null;
  currentUserRole: UserRole | null;
  currentUserIsAdmin: boolean;
  commentBlocked: boolean;
  initialLiked: boolean;
  likes: { userId: string; displayName: string }[];
  comments: NewsCommentData[];
};

export function NewsInteractions({
  articleId,
  currentUserId,
  currentUserName,
  currentUserRole,
  currentUserIsAdmin,
  commentBlocked,
  initialLiked,
  likes,
  comments,
}: Props) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [likerNames, setLikerNames] = useState(likes.map((like) => like.displayName));
  const [likeCount, setLikeCount] = useState(likes.length);
  const [commentBody, setCommentBody] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [message, setMessage] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const isModerator =
    currentUserIsAdmin ||
    currentUserRole === "CHAIRPERSON" ||
    currentUserRole === "VICE_CHAIRPERSON";

  async function toggleLike() {
    if (!currentUserId) {
      router.push("/logga-in");
      return;
    }
    setIsWorking(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/news/${encodeURIComponent(articleId)}/likes`,
        { method: liked ? "DELETE" : "POST" },
      );
      if (!response.ok) {
        setMessage("Gillningen kunde inte uppdateras.");
        return;
      }
      setLiked(!liked);
      setLikeCount((count) => (liked ? Math.max(0, count - 1) : count + 1));
      setLikerNames((names) => {
        if (liked) return names.filter((name) => name !== currentUserName);
        return currentUserName ? [...names, currentUserName] : names;
      });
      router.refresh();
    } catch {
      setMessage("Gillningen kunde inte uppdateras.");
    } finally {
      setIsWorking(false);
    }
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserId) {
      router.push("/logga-in");
      return;
    }
    setIsWorking(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/news/${encodeURIComponent(articleId)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: commentBody,
            parentId: replyTo?.id ?? null,
          }),
        },
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Kommentaren kunde inte publiceras.",
        );
        return;
      }
      setCommentBody("");
      setReplyTo(null);
      router.refresh();
    } catch {
      setMessage("Kommentaren kunde inte publiceras.");
    } finally {
      setIsWorking(false);
    }
  }

  async function saveEdit(commentId: string) {
    setIsWorking(true);
    setMessage("");
    try {
      const response = await fetch(`/api/news/comments/${encodeURIComponent(commentId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: editingBody }),
      });
      if (!response.ok) {
        setMessage("Kommentaren kunde inte redigeras.");
        return;
      }
      setEditingId(null);
      router.refresh();
    } catch {
      setMessage("Kommentaren kunde inte redigeras.");
    } finally {
      setIsWorking(false);
    }
  }

  async function deleteComment(commentId: string) {
    if (!window.confirm("Ta bort kommentaren?")) return;
    setIsWorking(true);
    setMessage("");
    try {
      const response = await fetch(`/api/news/comments/${encodeURIComponent(commentId)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setMessage("Kommentaren kunde inte tas bort.");
        return;
      }
      router.refresh();
    } catch {
      setMessage("Kommentaren kunde inte tas bort.");
    } finally {
      setIsWorking(false);
    }
  }

  const likeSummary =
    likeCount === 0
      ? ""
      : likeCount === 1
        ? `${likerNames[0] ?? "Någon"} gillar detta`
        : likeCount === 2
          ? `${likerNames[0] ?? "Någon"} och ${likerNames[1] ?? "någon"} gillar detta`
          : `${likerNames[0] ?? "Någon"} och ${likeCount - 1} andra gillar detta`;

  const topLevelComments = comments.filter((comment) => comment.parentId === null);

  return (
    <section className="news-interactions" aria-label="Gillningar och kommentarer">
      <div className="news-like-row">
        <button
          className={`news-like-button${liked ? " news-like-button-active" : ""}`}
          disabled={isWorking}
          onClick={toggleLike}
          type="button"
        >
          <span aria-hidden="true">👍</span>
          <span>{liked ? "Gillad" : "Gilla"}</span>
          <span className="news-like-count">{likeCount}</span>
        </button>
        {likeSummary && <p className="news-like-summary">{likeSummary}</p>}
      </div>

      <div className="news-comments">
        <h2>Kommentarer ({comments.length})</h2>
        {comments.length === 0 ? (
          <p className="news-comments-empty">Inga kommentarer ännu.</p>
        ) : (
          <div className="news-comment-list">
            {topLevelComments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                comments={comments}
                currentUserId={currentUserId}
                editingBody={editingBody}
                editingId={editingId}
                isModerator={isModerator}
                isWorking={isWorking}
                onDelete={deleteComment}
                onEdit={(item) => {
                  setEditingId(item.id);
                  setEditingBody(item.body);
                }}
                onReply={(item) =>
                  setReplyTo({ id: item.id, name: item.user.displayName })
                }
                onSaveEdit={saveEdit}
                setEditingBody={setEditingBody}
              />
            ))}
          </div>
        )}

        {currentUserId ? (
          commentBlocked ? (
            <p className="news-comment-blocked">
              Du är avstängd från att kommentera.
            </p>
          ) : (
            <form className="news-comment-form" onSubmit={submitComment}>
              {replyTo && (
                <p className="news-comment-replying">
                  Svarar på {replyTo.name}
                  <button type="button" onClick={() => setReplyTo(null)}>Avbryt</button>
                </p>
              )}
              <label>
                Kommentar
                <textarea
                  maxLength={2000}
                  onChange={(event) => setCommentBody(event.target.value)}
                  required
                  rows={4}
                  value={commentBody}
                />
              </label>
              <button
                className="header-action header-action-primary"
                disabled={isWorking || !commentBody.trim()}
                type="submit"
              >
                Publicera kommentar
              </button>
            </form>
          )
        ) : (
          <p className="news-comments-login">
            <Link href="/logga-in">Logga in</Link> för att gilla eller kommentera.
          </p>
        )}
        <p className="news-interactions-message" aria-live="polite">{message}</p>
      </div>
    </section>
  );
}

function CommentItem({
  comment,
  comments,
  currentUserId,
  editingBody,
  editingId,
  isModerator,
  isWorking,
  onDelete,
  onEdit,
  onReply,
  onSaveEdit,
  setEditingBody,
}: {
  comment: NewsCommentData;
  comments: NewsCommentData[];
  currentUserId: string | null;
  editingBody: string;
  editingId: string | null;
  isModerator: boolean;
  isWorking: boolean;
  onDelete: (id: string) => void;
  onEdit: (comment: NewsCommentData) => void;
  onReply: (comment: NewsCommentData) => void;
  onSaveEdit: (id: string) => void;
  setEditingBody: (body: string) => void;
}) {
  const replies = comments.filter((item) => item.parentId === comment.id);
  return (
    <article className="news-comment">
      <CommentAuthor comment={comment} />
      {editingId === comment.id ? (
        <div className="news-comment-edit">
          <textarea
            maxLength={2000}
            onChange={(event) => setEditingBody(event.target.value)}
            rows={4}
            value={editingBody}
          />
          <button
            className="secondary-submit"
            disabled={isWorking || !editingBody.trim()}
            onClick={() => onSaveEdit(comment.id)}
            type="button"
          >
            Spara
          </button>
        </div>
      ) : (
        <p className="news-comment-body">{comment.body}</p>
      )}
      <CommentMeta comment={comment} />
      <div className="news-comment-actions">
        {comment.parentId === null && currentUserId && (
          <button type="button" onClick={() => onReply(comment)}>Svara</button>
        )}
        {currentUserId === comment.user.id && editingId !== comment.id && (
          <button type="button" onClick={() => onEdit(comment)}>Redigera</button>
        )}
        {isModerator && (
          <button type="button" onClick={() => onDelete(comment.id)}>Ta bort</button>
        )}
      </div>
      {replies.length > 0 && (
        <div className="news-comment-replies">
          {replies.map((reply) => (
            <article className="news-comment news-comment-reply" key={reply.id}>
              <CommentAuthor comment={reply} />
              {editingId === reply.id ? (
                <div className="news-comment-edit">
                  <textarea
                    maxLength={2000}
                    onChange={(event) => setEditingBody(event.target.value)}
                    rows={4}
                    value={editingBody}
                  />
                  <button
                    className="secondary-submit"
                    disabled={isWorking || !editingBody.trim()}
                    onClick={() => onSaveEdit(reply.id)}
                    type="button"
                  >
                    Spara
                  </button>
                </div>
              ) : (
                <p className="news-comment-body">{reply.body}</p>
              )}
              <CommentMeta comment={reply} />
              <div className="news-comment-actions">
                {currentUserId === reply.user.id && editingId !== reply.id && (
                  <button type="button" onClick={() => onEdit(reply)}>Redigera</button>
                )}
                {isModerator && (
                  <button type="button" onClick={() => onDelete(reply.id)}>Ta bort</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </article>
  );
}

function CommentAuthor({ comment }: { comment: NewsCommentData }) {
  const href = `/profiler/${encodeURIComponent(comment.user.username)}`;
  return (
    <div className="news-comment-author">
      <Link aria-label={`Visa profil för ${comment.user.displayName}`} href={href}>
        {comment.user.avatarContentType ? (
          <Image
            alt=""
            className="news-comment-avatar"
            height={44}
            src={`/api/profiles/${encodeURIComponent(comment.user.username)}/avatar?v=${comment.user.updatedAt}`}
            unoptimized
            width={44}
          />
        ) : (
          <span className="news-comment-avatar news-comment-avatar-placeholder" aria-hidden="true">
            {comment.user.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
      </Link>
      <Link className="news-comment-name" href={href}>
        {comment.user.displayName}
      </Link>
    </div>
  );
}

function CommentMeta({ comment }: { comment: NewsCommentData }) {
  const created = new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(new Date(comment.createdAt));
  const edited = comment.editedAt
    ? new Intl.DateTimeFormat("sv-SE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Stockholm",
      }).format(new Date(comment.editedAt))
    : null;
  return (
    <p className="news-comment-meta">
      <time dateTime={comment.createdAt}>{created}</time>
      {edited && (
        <>
          <span aria-hidden="true"> · </span>
          <span>Redigerad <time dateTime={comment.editedAt ?? undefined}>{edited}</time></span>
        </>
      )}
    </p>
  );
}
