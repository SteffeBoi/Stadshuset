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
  const [message, setMessage] = useState("");

  async function openNotification(
    event: React.MouseEvent<HTMLAnchorElement>,
    notification: NotificationItem,
  ) {
    event.preventDefault();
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
      router.push(notification.href);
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
        className="header-action notification-menu-button"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        Notiser
        {notifications.length > 0 && (
          <span className="notification-count" aria-hidden="true">
            {notifications.length}
          </span>
        )}
      </button>
      {isOpen && (
        <div className="notification-menu-panel">
          <h2>Notiser</h2>
          {notifications.length === 0 ? (
            <p>Inga olästa notiser.</p>
          ) : (
            <ul>
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <a
                    href={notification.href}
                    onClick={(event) => void openNotification(event, notification)}
                  >
                    {busyId === notification.id ? "Öppnar..." : notification.title}
                  </a>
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
