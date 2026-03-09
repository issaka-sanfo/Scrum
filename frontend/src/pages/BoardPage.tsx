import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import { useProject } from "../hooks/useProjects";
import { useTasks } from "../hooks/useTasks";
import { useSprints } from "../hooks/useSprints";
import { COLUMN_CONFIG, Task, TaskStatus } from "../types";
import BoardColumn from "../components/Board/BoardColumn";
import BoardFilters from "../components/Board/BoardFilters";
import TaskCard from "../components/Board/TaskCard";
import TaskDetailModal from "../components/Task/TaskDetailModal";
import CreateTaskModal from "../components/Task/CreateTaskModal";
import { Plus } from "lucide-react";

export default function BoardPage() {
  const { projectId } = useParams();
  const { project } = useProject(projectId);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const { tasks, loading, refetch, moveTask } = useTasks(projectId, filters);
  const { sprints } = useSprints(projectId);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<TaskStatus>("BACKLOG");
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      BACKLOG: [],
      TODO: [],
      IN_PROGRESS: [],
      CODE_REVIEW: [],
      TESTING: [],
      DONE: [],
    };
    tasks.forEach((t) => {
      if (map[t.status]) map[t.status].push(t);
    });
    return map;
  }, [tasks]);

  const members = project?.members.map((m) => m.user) || [];
  const labels = project?.labels || [];

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    // Determine target column
    let targetStatus: TaskStatus;
    if (over.data.current?.type === "column") {
      targetStatus = over.data.current.status;
    } else if (over.data.current?.type === "task") {
      const overTask = tasks.find((t) => t.id === over.id);
      targetStatus = overTask?.status || task.status;
    } else {
      targetStatus = over.id as TaskStatus;
    }

    if (task.status === targetStatus && !over.data.current?.type) return;

    const columnTasks = tasksByStatus[targetStatus].filter((t) => t.id !== taskId);
    let newPosition: number;

    if (over.data.current?.type === "task") {
      const overIndex = columnTasks.findIndex((t) => t.id === over.id);
      newPosition = overIndex >= 0 ? overIndex : columnTasks.length;
    } else {
      newPosition = columnTasks.length;
    }

    moveTask(taskId, targetStatus, newPosition);
  };

  const handleAddTask = (status: TaskStatus) => {
    setCreateDefaultStatus(status);
    setShowCreateTask(true);
  };

  if (!projectId) return null;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm">
            <Link to="/" className="text-gray-500 hover:text-primary-600">
              Projects
            </Link>
            <span className="text-gray-400">/</span>
            <Link to={`/projects/${projectId}`} className="text-gray-500 hover:text-primary-600">
              {project?.key}
            </Link>
            <span className="text-gray-400">/</span>
            <span className="font-medium">Board</span>
          </div>
          <button
            onClick={() => setShowCreateTask(true)}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" /> Create Task
          </button>
        </div>
        <BoardFilters
          filters={filters}
          onFilterChange={setFilters}
          members={members}
          labels={labels}
          sprints={sprints}
        />
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            Loading board...
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-4 h-full min-w-max">
              {COLUMN_CONFIG.map((col) => (
                <BoardColumn
                  key={col.status}
                  status={col.status}
                  title={col.title}
                  color={col.color}
                  tasks={tasksByStatus[col.status]}
                  onTaskClick={(task) => setSelectedTaskId(task.id)}
                  onAddTask={() => handleAddTask(col.status)}
                />
              ))}
            </div>

            <DragOverlay>
              {activeTask ? (
                <div className="w-72 opacity-90">
                  <TaskCard task={activeTask} onClick={() => {}} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {/* Modals */}
      <TaskDetailModal
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={refetch}
        onDelete={() => refetch()}
        members={members}
        labels={labels}
        sprints={sprints}
      />

      <CreateTaskModal
        open={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        onCreated={refetch}
        projectId={projectId}
        defaultStatus={createDefaultStatus}
        members={members}
        labels={labels}
        sprints={sprints}
      />
    </div>
  );
}
