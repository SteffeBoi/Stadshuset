"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type NotificationItem = {
  id: string;
  title: string;
  href: string;
  createdAt: string;
  readAt: string | null;
};

export function NotificationMenu({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [isOpen, setIsOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isReadingAll, setIsReadingAll] = useState(false);
  const [message, setMessage] = useState("");

  async function readAll() {
    setIsReadingAll(true);
    setMessage("");
    try {
      const response = await fetch("/api/notifications/read", { method: "POST" });
      if (!response.ok) {
        setMessage("Notiserna kunde inte markeras som lästa.");
        return;
      }
      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })),
      );
    } catch {
      setMessage("Notiserna kunde inte markeras som lästa.");
    } finally {
      setIsReadingAll(false);
    }
  }

  async function openNotification(
    notification: NotificationItem,
    event?: React.MouseEvent<HTMLAnchorElement>,
  ) {
    event?.preventDefault();
    setBusyId(notification.id);
    setMessage("");
    try {
      const response = await fetch(
        `/api/notifications/${notification.id}/read`,
        { method: "POST" },
      );
      if (!response.ok) {
        setMessage("Notisen kunde inte markeras som läst. Försök igen.");
        return;
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
            : item,
        ),
      );
      if (notification.href) {
        router.push(notification.href);
      }
    } catch {
      setMessage("Kunde inte nå Stadshuset. Försök igen.");
    } finally {
      setBusyId(null);
    }
  }

  const unreadCount = notifications.filter((item) => item.readAt === null).length;

  return (
    <div className="notification-menu">
      <button
        aria-label={
          unreadCount > 0
            ? `Notiser, ${unreadCount} olästa`
            : "Notiser"
        }
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="header-icon-button notification-menu-button"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <svg
          aria-hidden="true"
          fill="none"
          height="21"
          viewBox="0 0 24 24"
          width="21"
        >
          <path
            d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.7"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="notification-count" aria-hidden="true">
            {unreadCount}
          </span>
        )}
      </button>
      {isOpen && (
        <div className="notification-menu-panel">
          <div className="notification-menu-heading">
            <h2>Notiser</h2>
            {unreadCount > 0 && (
              <button
                disabled={isReadingAll}
                onClick={() => void readAll()}
                type="button"
              >
                {isReadingAll ? "Läser..." : "Läs alla"}
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p>Inga notiser.</p>
          ) : (
            <ul>
              {notifications.map((notification) => (
                <li
                  className={notification.readAt ? "notification-read" : undefined}
                  key={notification.id}
                >
                  {notification.href ? (
                    <a
                      href={notification.href}
                      onClick={(event) => void openNotification(notification, event)}
                    >
                      {busyId === notification.id ? "Öppnar..." : notification.title}
                    </a>
                  ) : (
                    <button
                      className="notification-menu-read-button"
                      disabled={busyId === notification.id}
                      onClick={() => void openNotification(notification)}
                      type="button"
                    >
                      {busyId === notification.id ? "Läser..." : notification.title}
                    </button>
                  )}
                  <time dateTime={notification.createdAt}>
                    {new Intl.DateTimeFormat("sv-SE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Europe/Stockholm",
                    }).format(new Date(notification.createdAt))}
                  </time>
                  {notification.readAt && <span className="notification-read-label">Läst</span>}
                </li>
              ))}
            </ul>
          )}
          <p aria-live="polite" className="notification-menu-message">
            {message}
          </p>
        </div>
      )}
    </div>
  );
}
