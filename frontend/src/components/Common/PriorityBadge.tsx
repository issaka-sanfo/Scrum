import { Priority, PRIORITY_CONFIG } from "../../types";
import { AlertTriangle, ArrowDown, ArrowUp, Flame } from "lucide-react";

const icons: Record<Priority, typeof ArrowUp> = {
  LOW: ArrowDown,
  MEDIUM: ArrowUp,
  HIGH: ArrowUp,
  CRITICAL: Flame,
};

export default function PriorityBadge({ priority, showLabel = false }: { priority: Priority; showLabel?: boolean }) {
  const config = PRIORITY_CONFIG[priority];
  const Icon = icons[priority];

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${config.bgColor} ${config.color}`}>
      <Icon className="w-3 h-3" />
      {showLabel && config.label}
    </span>
  );
}
