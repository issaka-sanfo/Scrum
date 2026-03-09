import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useProject } from "../hooks/useProjects";
import { useSprints } from "../hooks/useSprints";
import api from "../services/api";
import Modal from "../components/Common/Modal";
import { Zap, Plus, Play, CheckCircle2, Clock, Target } from "lucide-react";

export default function SprintsPage() {
  const { projectId } = useParams();
  const { project } = useProject(projectId);
  const { sprints, loading, refetch } = useSprints(projectId);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!projectId) return;
    setCreating(true);
    try {
      await api.post("/sprints", {
        name,
        projectId,
        goal: goal || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setShowCreate(false);
      setName("");
      setGoal("");
      setStartDate("");
      setEndDate("");
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const handleStart = async (sprintId: string) => {
    try {
      await api.patch(`/sprints/${sprintId}/start`);
      refetch();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to start sprint");
    }
  };

  const handleComplete = async (sprintId: string) => {
    if (!confirm("Complete this sprint? Incomplete tasks will be moved out of the sprint.")) return;
    try {
      const res = await api.patch(`/sprints/${sprintId}/complete`);
      alert(
        `Sprint completed! ${res.data.completedTasks} tasks done, ${res.data.movedToBacklog} moved to backlog.`
      );
      refetch();
    } catch (err) {
      console.error(err);
    }
  };

  const statusStyles: Record<string, string> = {
    PLANNING: "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300",
    ACTIVE: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    COMPLETED: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link to="/" className="hover:text-primary-600">
              Projects
            </Link>
            <span>/</span>
            <Link to={`/projects/${projectId}`} className="hover:text-primary-600">
              {project?.key}
            </Link>
            <span>/</span>
            <span>Sprints</span>
          </div>
          <h1 className="text-2xl font-bold">Sprints</h1>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Sprint
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : sprints.length === 0 ? (
        <div className="text-center py-16 card">
          <Zap className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No sprints yet. Create your first sprint to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sprints.map((sprint) => {
            const pct =
              sprint.totalTasks && sprint.totalTasks > 0
                ? Math.round(((sprint.completedTasks || 0) / sprint.totalTasks) * 100)
                : 0;

            return (
              <div key={sprint.id} className="card p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{sprint.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded ${statusStyles[sprint.status]}`}>
                        {sprint.status}
                      </span>
                    </div>
                    {sprint.goal && <p className="text-sm text-gray-500">{sprint.goal}</p>}
                  </div>

                  <div className="flex gap-2">
                    {sprint.status === "PLANNING" && (
                      <button onClick={() => handleStart(sprint.id)} className="btn-primary text-sm flex items-center gap-1">
                        <Play className="w-3 h-3" /> Start
                      </button>
                    )}
                    {sprint.status === "ACTIVE" && (
                      <button onClick={() => handleComplete(sprint.id)} className="btn-secondary text-sm flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Complete
                      </button>
                    )}
                  </div>
                </div>

                {/* Dates */}
                {(sprint.startDate || sprint.endDate) && (
                  <div className="flex items-center gap-4 text-xs text-gray-400 mb-3">
                    {sprint.startDate && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Start: {new Date(sprint.startDate).toLocaleDateString()}
                      </span>
                    )}
                    {sprint.endDate && (
                      <span className="flex items-center gap-1">
                        <Target className="w-3 h-3" /> End: {new Date(sprint.endDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                )}

                {/* Progress */}
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{pct}%</span>
                </div>

                <div className="flex items-center gap-6 text-xs text-gray-400 mt-2">
                  <span>
                    {sprint.completedTasks || 0} / {sprint.totalTasks || 0} tasks
                  </span>
                  <span>
                    {sprint.completedPoints || 0} / {sprint.totalPoints || 0} points
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Sprint Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Sprint">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Sprint Name *</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sprint 4"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Goal</label>
            <textarea
              className="input"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Sprint goal..."
              rows={2}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Start Date</label>
              <input
                type="date"
                className="input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">End Date</label>
              <input
                type="date"
                className="input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button onClick={handleCreate} className="btn-primary" disabled={creating || !name.trim()}>
              {creating ? "Creating..." : "Create Sprint"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
