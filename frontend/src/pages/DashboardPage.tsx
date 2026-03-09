import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useProject } from "../hooks/useProjects";
import api from "../services/api";
import { ProjectStats, COLUMN_CONFIG, PRIORITY_CONFIG } from "../types";
import Avatar from "../components/Common/Avatar";
import {
  KanbanSquare,
  Zap,
  BarChart3,
  ListTodo,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";

export default function DashboardPage() {
  const { projectId } = useParams();
  const { project, loading: projectLoading } = useProject(projectId);
  const [stats, setStats] = useState<ProjectStats | null>(null);

  useEffect(() => {
    if (projectId) {
      api.get(`/projects/${projectId}/stats`).then((res) => setStats(res.data));
    }
  }, [projectId]);

  if (projectLoading || !project) {
    return <div className="p-6 text-center text-gray-400">Loading...</div>;
  }

  const totalTasks = stats?.tasksByStatus.reduce((sum, s) => sum + s._count, 0) || 0;
  const doneTasks = stats?.tasksByStatus.find((s) => s.status === "DONE")?._count || 0;
  const inProgressTasks = stats?.tasksByStatus.find((s) => s.status === "IN_PROGRESS")?._count || 0;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <Link to="/" className="hover:text-primary-600">
            Projects
          </Link>
          <span>/</span>
          <span>{project.key}</span>
        </div>
        <h1 className="text-2xl font-bold">{project.name}</h1>
        {project.description && <p className="text-gray-500 mt-1">{project.description}</p>}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <ListTodo className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalTasks}</p>
              <p className="text-xs text-gray-500">Total Tasks</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{doneTasks}</p>
              <p className="text-xs text-gray-500">Completed</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{inProgressTasks}</p>
              <p className="text-xs text-gray-500">In Progress</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Zap className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {stats?.activeSprint ? stats.activeSprint.tasks?.length || 0 : "—"}
              </p>
              <p className="text-xs text-gray-500">Sprint Tasks</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks by Status */}
        <div className="card p-5">
          <h3 className="font-semibold mb-4">Tasks by Status</h3>
          <div className="space-y-3">
            {COLUMN_CONFIG.map((col) => {
              const count = stats?.tasksByStatus.find((s) => s.status === col.status)?._count || 0;
              const pct = totalTasks > 0 ? (count / totalTasks) * 100 : 0;
              return (
                <div key={col.status} className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${col.color}`} />
                  <span className="text-sm w-28">{col.title}</span>
                  <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${col.color} rounded-full transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Sprint */}
        <div className="card p-5">
          <h3 className="font-semibold mb-4">Active Sprint</h3>
          {stats?.activeSprint ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium">{stats.activeSprint.name}</span>
                <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded">
                  Active
                </span>
              </div>
              {stats.activeSprint.goal && (
                <p className="text-sm text-gray-500 mb-3">{stats.activeSprint.goal}</p>
              )}
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <p className="text-xl font-bold">{stats.activeSprint.tasks?.length || 0}</p>
                  <p className="text-xs text-gray-500">Total Tasks</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <p className="text-xl font-bold">
                    {stats.activeSprint.tasks?.filter((t) => t.status === "DONE").length || 0}
                  </p>
                  <p className="text-xs text-gray-500">Completed</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-400 text-sm">No active sprint</p>
          )}
        </div>

        {/* Team Members */}
        <div className="card p-5">
          <h3 className="font-semibold mb-4">Team</h3>
          <div className="space-y-3">
            {project.members.map((m) => (
              <div key={m.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Avatar name={m.user.name} avatar={m.user.avatar} />
                  <div>
                    <p className="text-sm font-medium">{m.user.name}</p>
                    <p className="text-xs text-gray-400">{m.user.email}</p>
                  </div>
                </div>
                <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded capitalize">
                  {m.role.toLowerCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-5">
          <h3 className="font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {stats?.recentActivity?.slice(0, 10).map((a) => (
              <div key={a.id} className="flex items-start gap-2">
                <Avatar name={a.user.name} avatar={a.user.avatar} size="sm" />
                <div className="text-xs">
                  <span className="font-medium">{a.user.name}</span>{" "}
                  <span className="text-gray-500">{a.action}</span>{" "}
                  {a.task && (
                    <span className="font-medium text-primary-600">{a.task.title}</span>
                  )}
                  {a.details && <span className="text-gray-400 block mt-0.5">{a.details}</span>}
                  <span className="text-gray-400 block">{new Date(a.createdAt).toLocaleString()}</span>
                </div>
              </div>
            )) || <p className="text-sm text-gray-400">No recent activity</p>}
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="flex gap-3 mt-6">
        <Link to={`/projects/${projectId}/board`} className="btn-primary flex items-center gap-2">
          <KanbanSquare className="w-4 h-4" /> Open Board
        </Link>
        <Link to={`/projects/${projectId}/sprints`} className="btn-secondary flex items-center gap-2">
          <Zap className="w-4 h-4" /> Sprints
        </Link>
        <Link to={`/projects/${projectId}/metrics`} className="btn-secondary flex items-center gap-2">
          <BarChart3 className="w-4 h-4" /> Metrics
        </Link>
      </div>
    </div>
  );
}
