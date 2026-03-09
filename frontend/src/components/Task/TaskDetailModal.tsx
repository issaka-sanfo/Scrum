import { useState, useEffect } from "react";
import api from "../../services/api";
import { Task, Label, User, Sprint, PRIORITY_CONFIG, COLUMN_CONFIG } from "../../types";
import Modal from "../Common/Modal";
import Avatar from "../Common/Avatar";
import PriorityBadge from "../Common/PriorityBadge";
import ReactMarkdown from "react-markdown";
import {
  Calendar,
  Tag,
  User as UserIcon,
  MessageSquare,
  Clock,
  Edit3,
  Trash2,
  Send,
} from "lucide-react";

interface TaskDetailModalProps {
  taskId: string | null;
  onClose: () => void;
  onUpdate: () => void;
  onDelete: (taskId: string) => void;
  members: User[];
  labels: Label[];
  sprints: Sprint[];
}

export default function TaskDetailModal({
  taskId,
  onClose,
  onUpdate,
  onDelete,
  members,
  labels,
  sprints,
}: TaskDetailModalProps) {
  const [task, setTask] = useState<Task | null>(null);
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);

  // Editable fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [sprintId, setSprintId] = useState("");
  const [storyPoints, setStoryPoints] = useState("");
  const [dueDate, setDueDate] = useState("");

  useEffect(() => {
    if (!taskId) return;
    setLoading(true);
    api
      .get(`/tasks/${taskId}`)
      .then((res) => {
        const t = res.data;
        setTask(t);
        setTitle(t.title);
        setDescription(t.description || "");
        setStatus(t.status);
        setPriority(t.priority);
        setAssigneeId(t.assigneeId || "");
        setSprintId(t.sprintId || "");
        setStoryPoints(t.storyPoints?.toString() || "");
        setDueDate(t.dueDate ? t.dueDate.split("T")[0] : "");
      })
      .finally(() => setLoading(false));
  }, [taskId]);

  const handleSave = async () => {
    if (!task) return;
    try {
      await api.put(`/tasks/${task.id}`, {
        title,
        description,
        status,
        priority,
        assigneeId: assigneeId || null,
        sprintId: sprintId || null,
        storyPoints: storyPoints ? parseInt(storyPoints) : null,
        dueDate: dueDate || null,
      });
      setEditing(false);
      onUpdate();
      // Refresh task detail
      const res = await api.get(`/tasks/${task.id}`);
      setTask(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!task || !confirm("Delete this task?")) return;
    try {
      await api.delete(`/tasks/${task.id}`);
      onDelete(task.id);
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async () => {
    if (!task || !comment.trim()) return;
    try {
      await api.post(`/tasks/${task.id}/comments`, { content: comment });
      setComment("");
      const res = await api.get(`/tasks/${task.id}`);
      setTask(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  if (!taskId) return null;

  return (
    <Modal open={!!taskId} onClose={onClose} size="xl">
      {loading ? (
        <div className="p-8 text-center text-gray-400">Loading...</div>
      ) : task ? (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-4">
              {editing ? (
                <input
                  className="input text-lg font-semibold"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              ) : (
                <h2 className="text-lg font-semibold">{task.title}</h2>
              )}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => (editing ? handleSave() : setEditing(true))}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDelete}
                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Labels */}
            <div className="flex flex-wrap gap-1 mb-4">
              {task.labels.map((tl) => (
                <span
                  key={tl.labelId}
                  className="px-2 py-0.5 rounded text-xs font-medium text-white"
                  style={{ backgroundColor: tl.label.color }}
                >
                  {tl.label.name}
                </span>
              ))}
            </div>

            {/* Description */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold mb-2 text-gray-500">Description</h3>
              {editing ? (
                <textarea
                  className="input min-h-[120px]"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description (Markdown supported)"
                />
              ) : task.description ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{task.description}</ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm text-gray-400 italic">No description</p>
              )}
            </div>

            {editing && (
              <div className="flex gap-2 mb-6">
                <button onClick={handleSave} className="btn-primary text-sm">
                  Save Changes
                </button>
                <button onClick={() => setEditing(false)} className="btn-secondary text-sm">
                  Cancel
                </button>
              </div>
            )}

            {/* Comments */}
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-gray-500">
                <MessageSquare className="w-4 h-4" /> Comments
              </h3>

              <div className="flex gap-2 mb-4">
                <input
                  className="input text-sm flex-1"
                  placeholder="Add a comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleComment()}
                />
                <button onClick={handleComment} className="btn-primary px-3">
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {task.comments?.map((c) => (
                  <div key={c.id} className="flex gap-2">
                    <Avatar name={c.user.name} avatar={c.user.avatar} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{c.user.name}</span>
                        <span className="text-xs text-gray-400">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm mt-0.5">{c.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activity */}
            {task.activities && task.activities.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-gray-500">
                  <Clock className="w-4 h-4" /> Activity
                </h3>
                <div className="space-y-2">
                  {task.activities.slice(0, 10).map((a) => (
                    <div key={a.id} className="flex items-start gap-2 text-xs text-gray-500">
                      <Avatar name={a.user.name} avatar={a.user.avatar} size="sm" />
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">{a.user.name}</span>{" "}
                        {a.action} {a.details && <span className="text-gray-400">- {a.details}</span>}
                        <p className="text-gray-400">{new Date(a.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-56 shrink-0 space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1">Status</label>
              {editing ? (
                <select className="input text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {COLUMN_CONFIG.map((c) => (
                    <option key={c.status} value={c.status}>
                      {c.title}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm">{COLUMN_CONFIG.find((c) => c.status === task.status)?.title}</span>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1">Priority</label>
              {editing ? (
                <select className="input text-sm" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {Object.entries(PRIORITY_CONFIG).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              ) : (
                <PriorityBadge priority={task.priority} showLabel />
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1">Assignee</label>
              {editing ? (
                <select className="input text-sm" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              ) : task.assignee ? (
                <div className="flex items-center gap-2">
                  <Avatar name={task.assignee.name} avatar={task.assignee.avatar} size="sm" />
                  <span className="text-sm">{task.assignee.name}</span>
                </div>
              ) : (
                <span className="text-sm text-gray-400">Unassigned</span>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1">Sprint</label>
              {editing ? (
                <select className="input text-sm" value={sprintId} onChange={(e) => setSprintId(e.target.value)}>
                  <option value="">No Sprint</option>
                  {sprints.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm">{task.sprint?.name || "No sprint"}</span>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1">Story Points</label>
              {editing ? (
                <input
                  type="number"
                  className="input text-sm"
                  value={storyPoints}
                  onChange={(e) => setStoryPoints(e.target.value)}
                  min={0}
                  max={100}
                />
              ) : (
                <span className="text-sm">{task.storyPoints ?? "—"}</span>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-1">Due Date</label>
              {editing ? (
                <input
                  type="date"
                  className="input text-sm"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              ) : (
                <span className="text-sm">
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}
                </span>
              )}
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-400">
                Created by {task.creator.name}
                <br />
                {new Date(task.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-center text-gray-400">Task not found</p>
      )}
    </Modal>
  );
}
