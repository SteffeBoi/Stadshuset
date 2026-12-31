import Image from "next/image";
import type { ReactNode } from "react";

const INLINE_PATTERN =
  /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*\n]+)\*|_([^_\n]+)_/g;
const BLOCK_START =
  /^(?:#{1,6}\s|>\s?|```|(?:[-*+]\s|\d+\.\s)|(?:---+|___+|\*\*\*+)\s*$)/;

function isAllowedLink(url: string) {
  return (
    !/[\u0000-\u0020\\]/.test(url) &&
    (/^https?:\/\//i.test(url) ||
      /^mailto:/i.test(url) ||
      (url.startsWith("/") && !url.startsWith("//")))
  );
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  INLINE_PATTERN.lastIndex = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > cursor) {
      nodes.push(text.slice(cursor, match.index));
    }

    const key = `${keyPrefix}-${match.index}`;
    if (match[1] !== undefined) {
      const alt = match[1];
      const source = match[2];
      if (/^\/api\/news\/images\/[0-9a-f-]{36}$/i.test(source)) {
        nodes.push(
          <Image
            alt={alt}
            className="news-article-image"
            height={900}
            key={key}
            src={source}
            unoptimized
            width={1200}
          />,
        );
      } else {
        nodes.push(<span key={key}>{alt}</span>);
      }
    } else if (match[4] !== undefined) {
      const label = match[4];
      const url = match[5];
      nodes.push(
        isAllowedLink(url) ? (
          <a href={url} key={key} rel="noreferrer noopener" target="_blank">
            {renderInline(label, key)}
          </a>
        ) : (
          <span key={key}>{label}</span>
        ),
      );
    } else if (match[7] !== undefined) {
      nodes.push(<code key={key}>{match[7]}</code>);
    } else if (match[8] !== undefined || match[9] !== undefined) {
      nodes.push(
        <strong key={key}>{renderInline(match[8] ?? match[9], key)}</strong>,
      );
    } else if (match[10] !== undefined) {
      nodes.push(<del key={key}>{renderInline(match[10], key)}</del>);
    } else if (match[11] !== undefined || match[12] !== undefined) {
      nodes.push(
        <em key={key}>{renderInline(match[11] ?? match[12], key)}</em>,
      );
    }
    cursor = INLINE_PATTERN.lastIndex;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function isListItem(line: string) {
  return /^\s*(?:[-*+]\s|\d+\.\s)/.test(line);
}

function renderBlocks(lines: string[], keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      nodes.push(
        <pre key={`${keyPrefix}-code-${index}`}>
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const content = renderInline(heading[2], `${keyPrefix}-heading-${index}`);
      const key = `${keyPrefix}-heading-${index}`;
      const headingNode = (() => {
        switch (level) {
          case 1:
            return <h1 key={key}>{content}</h1>;
          case 2:
            return <h2 key={key}>{content}</h2>;
          case 3:
            return <h3 key={key}>{content}</h3>;
          case 4:
            return <h4 key={key}>{content}</h4>;
          case 5:
            return <h5 key={key}>{content}</h5>;
          default:
            return <h6 key={key}>{content}</h6>;
        }
      })();
      nodes.push(headingNode);
      index += 1;
      continue;
    }

    if (/^(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      nodes.push(<hr key={`${keyPrefix}-rule-${index}`} />);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      nodes.push(
        <blockquote key={`${keyPrefix}-quote-${index}`}>
          {renderBlocks(quoteLines, `${keyPrefix}-quote-${index}`)}
        </blockquote>,
      );
      continue;
    }

    if (isListItem(line)) {
      const ordered = /^\s*\d+\.\s/.test(line);
      const items: string[] = [];
      while (index < lines.length && isListItem(lines[index])) {
        items.push(lines[index].replace(/^\s*(?:[-*+]\s|\d+\.\s)/, ""));
        index += 1;
      }
      const listItems = items.map((item, itemIndex) => (
        <li key={`${keyPrefix}-list-item-${index}-${itemIndex}`}>
          {renderInline(item, `${keyPrefix}-list-${index}-${itemIndex}`)}
        </li>
      ));
      nodes.push(
        ordered ? (
          <ol key={`${keyPrefix}-list-${index}`}>{listItems}</ol>
        ) : (
          <ul key={`${keyPrefix}-list-${index}`}>{listItems}</ul>
        ),
      );
      continue;
    }

    const paragraphLines = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() !== "" &&
      !BLOCK_START.test(lines[index])
    ) {
      paragraphLines.push(lines[index]);
      index += 1;
    }
    nodes.push(
      <p key={`${keyPrefix}-paragraph-${index}`}>
        {renderInline(paragraphLines.join("\n"), `${keyPrefix}-paragraph-${index}`)}
      </p>,
    );
  }

  return nodes;
}

export function NewsMarkdown({ source }: { source: string }) {
  return (
    <div className="news-markdown">
      {renderBlocks(source.replace(/\r\n?/g, "\n").split("\n"), "news")}
    </div>
  );
}
