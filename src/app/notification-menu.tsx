"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type NotificationItem = {
  id: string;
  title: string;
  href: string;
  createdAt: string;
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
      setNotifications([]);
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
        current.filter((item) => item.id !== notification.id),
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

  return (
    <div className="notification-menu">
      <button
        aria-label={
          notifications.length > 0
            ? `Notiser, ${notifications.length} olästa`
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
        {notifications.length > 0 && (
          <span className="notification-count" aria-hidden="true">
            {notifications.length}
          </span>
        )}
      </button>
      {isOpen && (
        <div className="notification-menu-panel">
          <div className="notification-menu-heading">
            <h2>Notiser</h2>
            {notifications.length > 0 && (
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
            <p>Inga olästa notiser.</p>
          ) : (
            <ul>
              {notifications.map((notification) => (
                <li key={notification.id}>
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
