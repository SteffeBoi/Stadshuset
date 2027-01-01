"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function NewsArticleActions({ articleId }: { articleId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function closeMenu(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function closeMenuWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", closeMenuWithEscape);
    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", closeMenuWithEscape);
    };
  }, [menuOpen]);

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
    <div className="news-article-actions" ref={menuRef}>
      <button
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label="Artikelalternativ"
        className="news-article-menu-button"
        onClick={() => setMenuOpen((open) => !open)}
        type="button"
      >
        ⋮
      </button>
      {menuOpen && (
        <div className="news-article-menu" role="menu">
          <Link
            href={`/nyheter/${encodeURIComponent(articleId)}/redigera`}
            role="menuitem"
            onClick={() => setMenuOpen(false)}
          >
            Redigera artikel
          </Link>
          <button
            className="news-delete-button"
            disabled={isDeleting}
            onClick={deleteArticle}
            role="menuitem"
            type="button"
          >
            {isDeleting ? "Tar bort..." : "Ta bort artikel"}
          </button>
          {message && (
            <p aria-live="polite" className="news-publisher-message">
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
