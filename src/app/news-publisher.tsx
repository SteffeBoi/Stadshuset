"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

type UploadedImage = {
  token: string;
  file: File;
  altText: string;
};

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function NewsPublisher({
  article,
}: {
  article?: { id: string; title: string; excerpt: string; body: string };
}) {
  const router = useRouter();
  const [title, setTitle] = useState(article?.title ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [coverToken, setCoverToken] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function addImages(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setMessage("");
    const remainingSlots = MAX_IMAGES - images.length;
    if (selectedFiles.length > remainingSlots) {
      setMessage(`Du kan lägga till högst ${MAX_IMAGES} bilder.`);
      return;
    }

    const additions: UploadedImage[] = [];
    for (const file of selectedFiles) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setMessage("Bilderna måste vara JPEG, PNG eller WebP.");
        return;
      }
      if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
        setMessage("Varje bild får vara högst 5 MB.");
        return;
      }
      additions.push({
        token: crypto.randomUUID(),
        file,
        altText: formatImageAlt(file.name.replace(/\.[^.]+$/, "")),
      });
    }

    setImages((current) => [...current, ...additions]);
    if (additions.length > 0) {
      const newCoverToken = coverToken ?? additions[0].token;
      if (!coverToken) setCoverToken(newCoverToken);
      const inlineImages = additions.filter(({ token }) => token !== newCoverToken);
      setBody((current) => {
        const prefix = current.trim() ? `${current.trim()}\n\n` : "";
        return `${prefix}${inlineImages
          .map(({ token, altText }) => `![${altText}](upload-image:${token})`)
          .join("\n\n")}`;
      });
    }
  }

  function removeImage(token: string) {
    const remaining = images.filter((image) => image.token !== token);
    setImages(remaining);
    const promotedCover =
      coverToken === token ? (remaining[0]?.token ?? null) : coverToken;
    if (coverToken === token) setCoverToken(promotedCover);
    setBody((current) => {
      let updated = removeImageReference(current, token);
      if (promotedCover && promotedCover !== coverToken) {
        updated = removeImageReference(updated, promotedCover);
      }
      return updated.trim();
    });
  }

  function chooseCover(token: string) {
    if (token === coverToken) return;
    const nextCover = images.find((image) => image.token === token);
    const previousCover = images.find((image) => image.token === coverToken);
    if (!nextCover) return;

    setBody((current) => {
      let updated = removeImageReference(current, token);
      if (previousCover) updated = appendImageReference(updated, previousCover);
      return updated.trim();
    });
    setCoverToken(token);
  }

  function updateImageAltText(token: string, altText: string) {
    const markdownAlt = formatImageAlt(altText);
    setImages((current) =>
      current.map((image) =>
        image.token === token ? { ...image, altText } : image,
      ),
    );
    setBody((current) =>
      current.replace(
        imageReference(token),
        `![${markdownAlt}](upload-image:${token})`,
      ),
    );
  }

  async function publishArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      let response: Response;
      if (article) {
        response = await fetch(`/api/news/${encodeURIComponent(article.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, excerpt, body }),
        });
      } else {
        const formData = new FormData();
        formData.set("title", title);
        formData.set("excerpt", excerpt);
        formData.set("body", body);
        formData.set("coverToken", coverToken ?? "");
        images.forEach(({ token, file, altText }) => {
          formData.append(`image:${token}`, file);
          formData.set(`alt:${token}`, altText);
        });

        response = await fetch("/api/news", {
          method: "POST",
          body: formData,
        });
      }

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setMessage(`Servern svarade med fel (${response.status}).`);
        return;
      }

      if (!response.ok) {
        setMessage(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "Artikeln kunde inte publiceras.",
        );
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("id" in result) ||
        typeof result.id !== "string"
      ) {
        setMessage("Artikeln publicerades, men kunde inte öppnas.");
        return;
      }

      router.push(`/nyheter/${encodeURIComponent(result.id)}`);
      router.refresh();
    } catch {
      setMessage("Kunde inte nå nyhetssidan. Försök igen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="news-publisher" onSubmit={publishArticle}>
      <div>
        <h2>{article ? "Redigera artikel" : "Skriv en nyhet"}</h2>
        <p>
          {article
            ? "Uppdatera artikelns rubrik, sammanfattning eller innehåll."
            : "Publicera en uppdatering till hela guilden."}
        </p>
      </div>
      <label>
        Rubrik
        <input
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          required
          value={title}
        />
      </label>
      <label>
        Sammanfattning
        <textarea
          maxLength={320}
          onChange={(event) => setExcerpt(event.target.value)}
          required
          rows={2}
          value={excerpt}
        />
      </label>
      <label>
        Artikel
        <textarea
          maxLength={20_000}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={8}
          value={body}
        />
      </label>
      {!article && (
        <label>
          Lägg till bilder
          <input
            accept="image/jpeg,image/png,image/webp"
            disabled={isSubmitting || images.length >= MAX_IMAGES}
            multiple
            onChange={addImages}
            type="file"
          />
        </label>
      )}
      <p className="news-markdown-help">
        Formatering: <code>## Rubrik</code>, <code>**fetstil**</code>,{" "}
        <code>*kursiv*</code>, <code>~~struket~~</code>, <code>`kod`</code>,{" "}
        <code>[länk](https://…)</code>, <code>&gt; citat</code> och{" "}
        <code>- punktlista</code>.
        {!article &&
          " Bilder i artikeln infogas automatiskt; välj en uppladdad bild som huvudbild."}
      </p>
      {!article && images.length > 0 && (
        <fieldset className="news-cover-picker">
          <legend>Välj huvudbild och beskrivning</legend>
          <ul className="news-upload-list" aria-label="Uppladdade bilder">
            {images.map(({ token, file, altText }) => (
              <li key={token}>
                <div className="news-upload-image-details">
                  <span>{file.name}</span>
                  <label>
                    Alternativ text
                    <input
                      disabled={isSubmitting}
                      maxLength={240}
                      onChange={(event) =>
                        updateImageAltText(token, event.target.value)
                      }
                      value={altText}
                    />
                  </label>
                </div>
                <div className="news-upload-image-actions">
                  <label>
                    <input
                      checked={coverToken === token}
                      disabled={isSubmitting}
                      name="news-cover-image"
                      onChange={() => chooseCover(token)}
                      type="radio"
                    />
                    Huvudbild
                  </label>
                  <button
                    disabled={isSubmitting}
                    onClick={() => removeImage(token)}
                    type="button"
                  >
                    Ta bort
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      <button className="header-action header-action-primary" disabled={isSubmitting}>
        {isSubmitting
          ? article
            ? "Sparar..."
            : "Publicerar..."
          : article
            ? "Spara ändringar"
            : "Publicera nyhet"}
      </button>
      <p className="news-publisher-message" aria-live="polite">
        {message}
      </p>
    </form>
  );
}

function imageReference(token: string) {
  return new RegExp(`!\\[[^\\]]*\\]\\(upload-image:${token}\\)\\n?`, "i");
}

function removeImageReference(body: string, token: string) {
  return body.replace(imageReference(token), "").trim();
}

function appendImageReference(body: string, image: UploadedImage) {
  const reference = `![${formatImageAlt(image.altText)}](upload-image:${image.token})`;
  return body.trim() ? `${body.trim()}\n\n${reference}` : reference;
}

function formatImageAlt(altText: string) {
  return altText.replace(/[\]\\\r\n]/g, "").slice(0, 240);
}
