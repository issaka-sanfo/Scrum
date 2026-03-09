export type Role = "ADMIN" | "MEMBER" | "VIEWER";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TaskStatus = "BACKLOG" | "TODO" | "IN_PROGRESS" | "CODE_REVIEW" | "TESTING" | "DONE";
export type SprintStatus = "PLANNING" | "ACTIVE" | "COMPLETED";

export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
}

export interface ProjectMember {
  id: string;
  role: Role;
  user: User;
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  members: ProjectMember[];
  labels?: Label[];
  _count?: { tasks: number; sprints: number };
  createdAt: string;
  updatedAt: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
  projectId: string;
  _count?: { tasks: number };
}

export interface TaskLabel {
  taskId: string;
  labelId: string;
  label: Label;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  storyPoints: number | null;
  dueDate: string | null;
  position: number;
  projectId: string;
  assignee: User | null;
  assigneeId: string | null;
  creator: User;
  creatorId: string;
  sprint: Sprint | null;
  sprintId: string | null;
  labels: TaskLabel[];
  comments?: Comment[];
  activities?: Activity[];
  attachments?: Attachment[];
  _count?: { comments: number; attachments: number };
  createdAt: string;
  updatedAt: string;
}

export interface Sprint {
  id: string;
  name: string;
  goal: string | null;
  status: SprintStatus;
  startDate: string | null;
  endDate: string | null;
  projectId: string;
  tasks?: Task[];
  totalTasks?: number;
  completedTasks?: number;
  totalPoints?: number;
  completedPoints?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  content: string;
  user: User;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  action: string;
  details: string | null;
  user: User;
  task?: { id: string; title: string };
  createdAt: string;
}

export interface Attachment {
  id: string;
  filename: string;
  url: string;
  size: number;
  mimeType: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  message: string;
  read: boolean;
  link: string | null;
  createdAt: string;
}

export interface BurndownPoint {
  date: string;
  ideal: number;
  actual: number;
}

export interface VelocityPoint {
  name: string;
  committed: number;
  completed: number;
}

export interface ProjectStats {
  tasksByStatus: { status: TaskStatus; _count: number }[];
  tasksByPriority: { priority: Priority; _count: number }[];
  activeSprint: Sprint | null;
  recentActivity: Activity[];
}

export const COLUMN_CONFIG: { status: TaskStatus; title: string; color: string }[] = [
  { status: "BACKLOG", title: "Backlog", color: "bg-gray-400" },
  { status: "TODO", title: "To Do", color: "bg-blue-400" },
  { status: "IN_PROGRESS", title: "In Progress", color: "bg-yellow-400" },
  { status: "CODE_REVIEW", title: "Code Review", color: "bg-purple-400" },
  { status: "TESTING", title: "Testing", color: "bg-orange-400" },
  { status: "DONE", title: "Done", color: "bg-green-400" },
];

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; bgColor: string }> = {
  LOW: { label: "Low", color: "text-gray-500", bgColor: "bg-gray-100 dark:bg-gray-700" },
  MEDIUM: { label: "Medium", color: "text-blue-500", bgColor: "bg-blue-100 dark:bg-blue-900" },
  HIGH: { label: "High", color: "text-orange-500", bgColor: "bg-orange-100 dark:bg-orange-900" },
  CRITICAL: { label: "Critical", color: "text-red-500", bgColor: "bg-red-100 dark:bg-red-900" },
};
