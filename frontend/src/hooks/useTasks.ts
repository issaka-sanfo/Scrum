import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { Task, TaskStatus } from "../types";
import { getSocket } from "../services/socket";

export function useTasks(projectId: string | undefined, filters?: Record<string, string>) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({ projectId, ...filters });
      const res = await api.get(`/tasks?${params}`);
      setTasks(res.data.tasks);
    } catch (err) {
      console.error("Failed to fetch tasks:", err);
    } finally {
      setLoading(false);
    }
  }, [projectId, filters]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Socket listeners for real-time updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !projectId) return;

    socket.emit("join-project", projectId);

    socket.on("task:created", (task: Task) => {
      setTasks((prev) => [...prev, task]);
    });

    socket.on("task:updated", (task: Task) => {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
    });

    socket.on("task:moved", ({ task }: { task: Task; oldStatus: TaskStatus; newStatus: TaskStatus }) => {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
    });

    socket.on("task:deleted", ({ id }: { id: string }) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
    });

    return () => {
      socket.emit("leave-project", projectId);
      socket.off("task:created");
      socket.off("task:updated");
      socket.off("task:moved");
      socket.off("task:deleted");
    };
  }, [projectId]);

  const moveTask = async (taskId: string, status: TaskStatus, position: number) => {
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status, position } : t))
    );

    try {
      await api.patch(`/tasks/${taskId}/move`, { status, position });
    } catch (err) {
      console.error("Failed to move task:", err);
      fetchTasks(); // Rollback
    }
  };

  return { tasks, loading, refetch: fetchTasks, moveTask };
}
