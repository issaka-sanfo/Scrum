import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useProject } from "../hooks/useProjects";
import api from "../services/api";

export default function SettingsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { project, refetch } = useProject(projectId);

  const [name, setName] = useState(project?.name || "");
  const [description, setDescription] = useState(project?.description || "");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("MEMBER");
  const [saving, setSaving] = useState(false);

  // Update name/description when project loads
  if (project && !name) {
    setName(project.name);
    setDescription(project.description || "");
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/projects/${projectId}`, { name, description });
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async () => {
    try {
      await api.post(`/projects/${projectId}/members`, { email: memberEmail, role: memberRole });
      setMemberEmail("");
      refetch();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to add member");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this project? This cannot be undone.")) return;
    try {
      await api.delete(`/projects/${projectId}`);
      navigate("/");
    } catch (err) {
      console.error(err);
    }
  };

  if (!project) return <div className="p-6 text-center text-gray-400">Loading...</div>;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-primary-600">Projects</Link>
        <span>/</span>
        <Link to={`/projects/${projectId}`} className="hover:text-primary-600">{project.key}</Link>
        <span>/</span>
        <span>Settings</span>
      </div>

      <h1 className="text-2xl font-bold mb-6">Project Settings</h1>

      <div className="card p-5 mb-6">
        <h2 className="font-semibold mb-4">General</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>
          <button onClick={handleSave} className="btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      <div className="card p-5 mb-6">
        <h2 className="font-semibold mb-4">Add Member</h2>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            value={memberEmail}
            onChange={(e) => setMemberEmail(e.target.value)}
            placeholder="user@example.com"
          />
          <select className="input w-auto" value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button onClick={handleAddMember} className="btn-primary" disabled={!memberEmail.includes("@")}>
            Add
          </button>
        </div>
      </div>

      <div className="card p-5 border-red-200 dark:border-red-800">
        <h2 className="font-semibold mb-2 text-red-600">Danger Zone</h2>
        <p className="text-sm text-gray-500 mb-4">Permanently delete this project and all its data.</p>
        <button onClick={handleDelete} className="btn-danger">
          Delete Project
        </button>
      </div>
    </div>
  );
}
