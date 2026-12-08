import { useState } from "react";

/*
 * Minimal app state for the shell (current user + notifications).
 * Replace with the real Cost stores when the PRD defines them; keep the same hook names
 * so AppTopbar does not change.
 */
export type AppNotification = { id: string; title: string; time: string; tone: "green" | "amber" | "red" | "blue"; read: boolean };

export function useCurrentUser() {
  return { currentUser: { name: "Abdul Karim", role: "Cost Manager" } };
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const markAllRead = () => setNotifications((list) => list.map((n) => ({ ...n, read: true })));
  return { notifications, unreadCount, markAllRead };
}
