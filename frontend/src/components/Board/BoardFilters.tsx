import { Priority, Label, User, Sprint } from "../../types";
import { Filter, X } from "lucide-react";

interface BoardFiltersProps {
  filters: {
    assigneeId?: string;
    priority?: string;
    labelId?: string;
    sprintId?: string;
    search?: string;
  };
  onFilterChange: (filters: any) => void;
  members: User[];
  labels: Label[];
  sprints: Sprint[];
}

export default function BoardFilters({ filters, onFilterChange, members, labels, sprints }: BoardFiltersProps) {
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <Filter className="w-4 h-4 text-gray-400" />

      <select
        className="input py-1.5 text-sm w-auto"
        value={filters.assigneeId || ""}
        onChange={(e) => onFilterChange({ ...filters, assigneeId: e.target.value || undefined })}
      >
        <option value="">All Members</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>

      <select
        className="input py-1.5 text-sm w-auto"
        value={filters.priority || ""}
        onChange={(e) => onFilterChange({ ...filters, priority: e.target.value || undefined })}
      >
        <option value="">All Priorities</option>
        <option value="LOW">Low</option>
        <option value="MEDIUM">Medium</option>
        <option value="HIGH">High</option>
        <option value="CRITICAL">Critical</option>
      </select>

      <select
        className="input py-1.5 text-sm w-auto"
        value={filters.labelId || ""}
        onChange={(e) => onFilterChange({ ...filters, labelId: e.target.value || undefined })}
      >
        <option value="">All Labels</option>
        {labels.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>

      <select
        className="input py-1.5 text-sm w-auto"
        value={filters.sprintId || ""}
        onChange={(e) => onFilterChange({ ...filters, sprintId: e.target.value || undefined })}
      >
        <option value="">All Sprints</option>
        {sprints.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      {hasFilters && (
        <button
          onClick={() => onFilterChange({})}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          <X className="w-3 h-3" /> Clear
        </button>
      )}
    </div>
  );
}
