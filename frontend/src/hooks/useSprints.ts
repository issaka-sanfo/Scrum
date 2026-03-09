import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { Sprint, BurndownPoint, VelocityPoint } from "../types";

export function useSprints(projectId: string | undefined) {
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSprints = useCallback(async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      const res = await api.get(`/sprints?projectId=${projectId}`);
      setSprints(res.data);
    } catch (err) {
      console.error("Failed to fetch sprints:", err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSprints();
  }, [fetchSprints]);

  return { sprints, loading, refetch: fetchSprints };
}

export function useBurndown(sprintId: string | undefined) {
  const [data, setData] = useState<{ totalPoints: number; burndownData: BurndownPoint[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sprintId) return;
    api
      .get(`/sprints/${sprintId}/burndown`)
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sprintId]);

  return { data, loading };
}

export function useVelocity(projectId: string | undefined) {
  const [data, setData] = useState<{ velocityData: VelocityPoint[]; avgVelocity: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!projectId) return;
    api
      .get(`/sprints/velocity/${projectId}`)
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [projectId]);

  return { data, loading };
}
