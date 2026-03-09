import { useState } from "react";
import { Link } from "react-router-dom";
import { useProjects } from "../hooks/useProjects";
import Modal from "../components/Common/Modal";
import Avatar from "../components/Common/Avatar";
import api from "../services/api";
import { FolderKanban, Plus, Users, ListTodo, Zap } from "lucide-react";

export default function ProjectsPage() {
  const { projects, loading, refetch } = useProjects();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await api.post("/projects", { name, key: key.toUpperCase(), description: description || undefined });
      setShowCreate(false);
      setName("");
      setKey("");
      setDescription("");
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your agile projects</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16">
          <FolderKanban className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-600 dark:text-gray-300">No projects yet</h2>
          <p className="text-gray-400 mt-2">Create your first project to get started</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mt-4">
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="card p-5 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded">
                      {project.key}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold mt-1 group-hover:text-primary-600 transition-colors">
                    {project.name}
                  </h3>
                </div>
              </div>

              {project.description && (
                <p className="text-sm text-gray-500 mb-3 line-clamp-2">{project.description}</p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <ListTodo className="w-3.5 h-3.5" /> {project._count?.tasks || 0} tasks
                  </span>
                  <span className="flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> {project._count?.sprints || 0} sprints
                  </span>
                </div>

                <div className="flex -space-x-1">
                  {project.members.slice(0, 3).map((m) => (
                    <Avatar key={m.id} name={m.user.name} avatar={m.user.avatar} size="sm" />
                  ))}
                  {project.members.length > 3 && (
                    <span className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center text-[10px] font-medium">
                      +{project.members.length - 3}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Project">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Project Name *</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Awesome Project"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Project Key *</label>
            <input
              className="input uppercase"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="MAP"
              maxLength={10}
            />
            <p className="text-xs text-gray-400 mt-1">2-10 characters, used as task prefix</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="btn-primary"
              disabled={creating || !name.trim() || key.length < 2}
            >
              {creating ? "Creating..." : "Create Project"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
