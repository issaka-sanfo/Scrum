import { Link, useLocation, useParams } from "react-router-dom";
import {
  LayoutDashboard,
  KanbanSquare,
  Zap,
  BarChart3,
  Settings,
  FolderKanban,
  ChevronLeft,
} from "lucide-react";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation();
  const { projectId } = useParams();

  const projectLinks = projectId
    ? [
        { to: `/projects/${projectId}`, icon: LayoutDashboard, label: "Dashboard" },
        { to: `/projects/${projectId}/board`, icon: KanbanSquare, label: "Board" },
        { to: `/projects/${projectId}/sprints`, icon: Zap, label: "Sprints" },
        { to: `/projects/${projectId}/metrics`, icon: BarChart3, label: "Metrics" },
        { to: `/projects/${projectId}/settings`, icon: Settings, label: "Settings" },
      ]
    : [];

  return (
    <aside
      className={`${
        collapsed ? "w-16" : "w-60"
      } bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-all duration-200 h-full`}
    >
      <div className="p-4 flex items-center justify-between">
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-primary-600" />
            <span className="font-bold text-lg">ScrumBoard</span>
          </Link>
        )}
        <button
          onClick={onToggle}
          className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1">
        <Link
          to="/"
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            location.pathname === "/"
              ? "bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300"
              : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
          }`}
        >
          <FolderKanban className="w-5 h-5 shrink-0" />
          {!collapsed && "Projects"}
        </Link>

        {projectLinks.length > 0 && (
          <>
            {!collapsed && (
              <div className="px-3 pt-4 pb-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Current Project</p>
              </div>
            )}
            {projectLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === link.to
                    ? "bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                <link.icon className="w-5 h-5 shrink-0" />
                {!collapsed && link.label}
              </Link>
            ))}
          </>
        )}
      </nav>
    </aside>
  );
}
