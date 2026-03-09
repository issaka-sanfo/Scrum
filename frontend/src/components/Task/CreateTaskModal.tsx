import { useState, FormEvent } from "react";
import api from "../../services/api";
import { TaskStatus, Label, User, Sprint } from "../../types";
import Modal from "../Common/Modal";

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  projectId: string;
  defaultStatus?: TaskStatus;
  members: User[];
  labels: Label[];
  sprints: Sprint[];
}

export default function CreateTaskModal({
  open,
  onClose,
  onCreated,
  projectId,
  defaultStatus = "BACKLOG",
  members,
  labels,
  sprints,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState("MEDIUM");
  const [assigneeId, setAssigneeId] = useState("");
  const [sprintId, setSprintId] = useState("");
  const [storyPoints, setStoryPoints] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/tasks", {
        title,
        description: description || undefined,
        projectId,
        status,
        priority,
        assigneeId: assigneeId || undefined,
        sprintId: sprintId || undefined,
        storyPoints: storyPoints ? parseInt(storyPoints) : undefined,
        dueDate: dueDate || undefined,
        labelIds: selectedLabels,
      });
      onCreated();
      onClose();
      // Reset form
      setTitle("");
      setDescription("");
      setStatus(defaultStatus);
      setPriority("MEDIUM");
      setAssigneeId("");
      setSprintId("");
      setStoryPoints("");
      setDueDate("");
      setSelectedLabels([]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleLabel = (id: string) => {
    setSelectedLabels((prev) =>
      prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id]
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Task" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Title *</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Task title"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            className="input min-h-[100px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description (Markdown supported)"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              <option value="BACKLOG">Backlog</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="CODE_REVIEW">Code Review</option>
              <option value="TESTING">Testing</option>
              <option value="DONE">Done</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Priority</label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Assignee</label>
            <select className="input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Sprint</label>
            <select className="input" value={sprintId} onChange={(e) => setSprintId(e.target.value)}>
              <option value="">No Sprint</option>
              {sprints
                .filter((s) => s.status !== "COMPLETED")
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Story Points</label>
            <input
              type="number"
              className="input"
              value={storyPoints}
              onChange={(e) => setStoryPoints(e.target.value)}
              min={0}
              max={100}
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Due Date</label>
            <input
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        {/* Labels */}
        <div>
          <label className="block text-sm font-medium mb-2">Labels</label>
          <div className="flex flex-wrap gap-2">
            {labels.map((label) => (
              <button
                key={label.id}
                type="button"
                onClick={() => toggleLabel(label.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  selectedLabels.includes(label.id)
                    ? "text-white ring-2 ring-offset-1"
                    : "text-white opacity-50 hover:opacity-75"
                }`}
                style={{
                  backgroundColor: label.color,
                  ...(selectedLabels.includes(label.id) ? { ringColor: label.color } : {}),
                }}
              >
                {label.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={loading || !title.trim()}>
            {loading ? "Creating..." : "Create Task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
