import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task, PRIORITY_CONFIG } from "../../types";
import Avatar from "../Common/Avatar";
import PriorityBadge from "../Common/PriorityBadge";
import { MessageSquare, Paperclip, Calendar } from "lucide-react";

interface TaskCardProps {
  task: Task;
  onClick: () => void;
}

export default function TaskCard({ task, onClick }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "DONE";

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`card p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow ${
        isDragging ? "opacity-50 shadow-lg" : ""
      }`}
      onClick={(e) => {
        if (!isDragging) onClick();
      }}
    >
      {/* Labels */}
      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.map((tl) => (
            <span
              key={tl.labelId}
              className="px-2 py-0.5 rounded text-[10px] font-medium text-white"
              style={{ backgroundColor: tl.label.color }}
            >
              {tl.label.name}
            </span>
          ))}
        </div>
      )}

      {/* Title */}
      <h4 className="text-sm font-medium mb-2 line-clamp-2">{task.title}</h4>

      {/* Meta */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PriorityBadge priority={task.priority} />
          {task.storyPoints != null && (
            <span className="text-xs bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded font-medium">
              {task.storyPoints}pt
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {task._count && task._count.comments > 0 && (
            <span className="flex items-center gap-0.5 text-xs text-gray-400">
              <MessageSquare className="w-3 h-3" /> {task._count.comments}
            </span>
          )}
          {task._count && task._count.attachments > 0 && (
            <span className="flex items-center gap-0.5 text-xs text-gray-400">
              <Paperclip className="w-3 h-3" /> {task._count.attachments}
            </span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-1">
          {task.dueDate && (
            <span
              className={`flex items-center gap-1 text-xs ${
                isOverdue ? "text-red-500" : "text-gray-400"
              }`}
            >
              <Calendar className="w-3 h-3" />
              {new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          )}
        </div>
        {task.assignee && <Avatar name={task.assignee.name} avatar={task.assignee.avatar} size="sm" />}
      </div>
    </div>
  );
}
