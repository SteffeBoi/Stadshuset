"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function NewsArticleActions({ articleId }: { articleId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  async function deleteArticle() {
    if (!window.confirm("Är du säker på att du vill ta bort artikeln?")) return;
    setMessage("");
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/news/${encodeURIComponent(articleId)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const result: unknown = await response.json().catch(() => null);
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Artikeln kunde inte tas bort.",
        );
        return;
      }
      router.push("/nyheter");
      router.refresh();
    } catch {
      setMessage("Kunde inte nå nyhetssidan. Försök igen.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="news-article-actions">
      <Link
        className="header-action header-action-primary"
        href={`/nyheter/${encodeURIComponent(articleId)}/redigera`}
      >
        Redigera artikel
      </Link>
      <button
        className="news-delete-button"
        disabled={isDeleting}
        onClick={deleteArticle}
        type="button"
      >
        {isDeleting ? "Tar bort..." : "Ta bort artikel"}
      </button>
      <p aria-live="polite" className="news-publisher-message">
        {message}
      </p>
    </div>
  );
}
