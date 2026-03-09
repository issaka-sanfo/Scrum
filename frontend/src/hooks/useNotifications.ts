import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { Notification } from "../types";
import { getSocket } from "../services/socket";

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get("/notifications");
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();

    const socket = getSocket();
    if (socket) {
      socket.on("notification:new", fetchNotifications);
      return () => {
        socket.off("notification:new", fetchNotifications);
      };
    }
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    fetchNotifications();
  };

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    fetchNotifications();
  };

  return { notifications, unreadCount, markAsRead, markAllRead, refetch: fetchNotifications };
}
