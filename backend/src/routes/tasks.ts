import { Router, Response } from "express";
import { body, param, query } from "express-validator";
import prisma from "../config/database";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { AuthRequest, TaskFilterQuery } from "../types";
import { getIO } from "../socket";

const router = Router();
router.use(authenticate);

// List tasks with filters
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const {
      status,
      priority,
      assigneeId,
      labelId,
      search,
      sprintId,
      page = "1",
      limit = "50",
    } = req.query as TaskFilterQuery;

    const projectId = req.query.projectId as string;
    if (!projectId) {
      res.status(400).json({ error: "projectId is required" });
      return;
    }

    const where: any = { projectId };

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (sprintId) where.sprintId = sprintId;
    if (labelId) where.labels = { some: { labelId } };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          assignee: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true, avatar: true } },
          labels: { include: { label: true } },
          _count: { select: { comments: true, attachments: true } },
        },
        orderBy: [{ status: "asc" }, { position: "asc" }],
        skip,
        take: parseInt(limit),
      }),
      prisma.task.count({ where }),
    ]);

    res.json({ tasks, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

// Create task
router.post(
  "/",
  [
    body("title").trim().isLength({ min: 1, max: 200 }),
    body("projectId").isUUID(),
    body("description").optional().trim(),
    body("status").optional().isIn(["BACKLOG", "TODO", "IN_PROGRESS", "CODE_REVIEW", "TESTING", "DONE"]),
    body("priority").optional().isIn(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    body("assigneeId").optional().isUUID(),
    body("sprintId").optional().isUUID(),
    body("storyPoints").optional().isInt({ min: 0, max: 100 }),
    body("dueDate").optional().isISO8601(),
    body("labelIds").optional().isArray(),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { title, projectId, description, status, priority, assigneeId, sprintId, storyPoints, dueDate, labelIds } =
        req.body;

      // Get max position for the column
      const maxPos = await prisma.task.findFirst({
        where: { projectId, status: status || "BACKLOG" },
        orderBy: { position: "desc" },
        select: { position: true },
      });

      const task = await prisma.task.create({
        data: {
          title,
          projectId,
          description,
          status: status || "BACKLOG",
          priority: priority || "MEDIUM",
          assigneeId,
          sprintId,
          storyPoints,
          dueDate: dueDate ? new Date(dueDate) : undefined,
          creatorId: req.userId!,
          position: (maxPos?.position ?? -1) + 1,
          labels: labelIds?.length
            ? { createMany: { data: labelIds.map((id: string) => ({ labelId: id })) } }
            : undefined,
        },
        include: {
          assignee: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true, avatar: true } },
          labels: { include: { label: true } },
          _count: { select: { comments: true, attachments: true } },
        },
      });

      // Create activity
      await prisma.activity.create({
        data: {
          taskId: task.id,
          userId: req.userId!,
          action: "created",
          details: `Created task "${title}"`,
        },
      });

      // Notify via WebSocket
      getIO().to(`project:${projectId}`).emit("task:created", task);

      res.status(201).json(task);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create task" });
    }
  }
);

// Get single task
router.get("/:id", param("id").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id as string },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        creator: { select: { id: true, name: true, email: true, avatar: true } },
        labels: { include: { label: true } },
        comments: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
        },
        activities: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
          take: 50,
        },
        attachments: { orderBy: { createdAt: "desc" } },
        sprint: { select: { id: true, name: true, status: true } },
      },
    });

    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    res.json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch task" });
  }
});

// Update task
router.put(
  "/:id",
  [
    param("id").isUUID(),
    body("title").optional().trim().isLength({ min: 1, max: 200 }),
    body("description").optional().trim(),
    body("status").optional().isIn(["BACKLOG", "TODO", "IN_PROGRESS", "CODE_REVIEW", "TESTING", "DONE"]),
    body("priority").optional().isIn(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    body("assigneeId").optional({ values: "null" }).isUUID(),
    body("sprintId").optional({ values: "null" }).isUUID(),
    body("storyPoints").optional({ values: "null" }).isInt({ min: 0, max: 100 }),
    body("dueDate").optional({ values: "null" }).isISO8601(),
    body("position").optional().isInt({ min: 0 }),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const existing = await prisma.task.findUnique({ where: { id: req.params.id as string } });
      if (!existing) {
        res.status(404).json({ error: "Task not found" });
        return;
      }

      const data: any = {};
      const changes: string[] = [];

      for (const field of ["title", "description", "status", "priority", "assigneeId", "sprintId", "storyPoints"]) {
        if (req.body[field] !== undefined) {
          data[field] = req.body[field];
          if (field === "status" && req.body.status !== existing.status) {
            changes.push(`Status: ${existing.status} → ${req.body.status}`);
          }
        }
      }

      if (req.body.dueDate !== undefined) {
        data.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
      }
      if (req.body.position !== undefined) {
        data.position = req.body.position;
      }

      const task = await prisma.task.update({
        where: { id: req.params.id as string },
        data,
        include: {
          assignee: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true, avatar: true } },
          labels: { include: { label: true } },
          _count: { select: { comments: true, attachments: true } },
        },
      });

      // Activity log
      if (changes.length > 0) {
        await prisma.activity.create({
          data: {
            taskId: task.id,
            userId: req.userId!,
            action: "updated",
            details: changes.join(", "),
          },
        });
      }

      getIO().to(`project:${task.projectId}`).emit("task:updated", task);

      // Notify assignee if changed
      if (req.body.assigneeId && req.body.assigneeId !== existing.assigneeId) {
        await prisma.notification.create({
          data: {
            userId: req.body.assigneeId,
            message: `You were assigned to "${task.title}"`,
            link: `/projects/${task.projectId}/board?task=${task.id}`,
          },
        });
        getIO().to(`user:${req.body.assigneeId}`).emit("notification:new");
      }

      res.json(task);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update task" });
    }
  }
);

// Move task (drag & drop)
router.patch(
  "/:id/move",
  [
    param("id").isUUID(),
    body("status").isIn(["BACKLOG", "TODO", "IN_PROGRESS", "CODE_REVIEW", "TESTING", "DONE"]),
    body("position").isInt({ min: 0 }),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { status, position } = req.body;
      const task = await prisma.task.findUnique({ where: { id: req.params.id as string } });
      if (!task) {
        res.status(404).json({ error: "Task not found" });
        return;
      }

      const oldStatus = task.status;

      // Shift positions in target column
      await prisma.task.updateMany({
        where: {
          projectId: task.projectId,
          status,
          position: { gte: position },
          id: { not: task.id },
        },
        data: { position: { increment: 1 } },
      });

      const updated = await prisma.task.update({
        where: { id: task.id },
        data: { status, position },
        include: {
          assignee: { select: { id: true, name: true, avatar: true } },
          creator: { select: { id: true, name: true, avatar: true } },
          labels: { include: { label: true } },
          _count: { select: { comments: true, attachments: true } },
        },
      });

      if (oldStatus !== status) {
        await prisma.activity.create({
          data: {
            taskId: task.id,
            userId: req.userId!,
            action: "moved",
            details: `${oldStatus} → ${status}`,
          },
        });
      }

      getIO().to(`project:${task.projectId}`).emit("task:moved", {
        task: updated,
        oldStatus,
        newStatus: status,
      });

      res.json(updated);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to move task" });
    }
  }
);

// Delete task
router.delete("/:id", param("id").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id as string } });
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    await prisma.task.delete({ where: { id: req.params.id as string } });
    getIO().to(`project:${task.projectId}`).emit("task:deleted", { id: task.id, status: task.status });

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete task" });
  }
});

// Add comment
router.post(
  "/:id/comments",
  [param("id").isUUID(), body("content").trim().isLength({ min: 1 })],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const comment = await prisma.comment.create({
        data: {
          taskId: req.params.id as string,
          userId: req.userId!,
          content: req.body.content,
        },
        include: { user: { select: { id: true, name: true, avatar: true } } },
      });

      const task = await prisma.task.findUnique({
        where: { id: req.params.id as string },
        select: { projectId: true, title: true, assigneeId: true },
      });

      if (task) {
        await prisma.activity.create({
          data: {
            taskId: req.params.id as string,
            userId: req.userId!,
            action: "commented",
            details: req.body.content.substring(0, 100),
          },
        });

        getIO().to(`project:${task.projectId}`).emit("comment:created", {
          taskId: req.params.id as string,
          comment,
        });

        // Notify task assignee
        if (task.assigneeId && task.assigneeId !== req.userId) {
          await prisma.notification.create({
            data: {
              userId: task.assigneeId,
              message: `New comment on "${task.title}"`,
              link: `/projects/${task.projectId}/board?task=${req.params.id as string}`,
            },
          });
        }
      }

      res.status(201).json(comment);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to add comment" });
    }
  }
);

// Update task labels
router.put(
  "/:id/labels",
  [param("id").isUUID(), body("labelIds").isArray()],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      await prisma.taskLabel.deleteMany({ where: { taskId: req.params.id as string } });

      if (req.body.labelIds.length > 0) {
        await prisma.taskLabel.createMany({
          data: req.body.labelIds.map((labelId: string) => ({
            taskId: req.params.id as string,
            labelId,
          })),
        });
      }

      const task = await prisma.task.findUnique({
        where: { id: req.params.id as string },
        include: { labels: { include: { label: true } } },
      });

      res.json(task?.labels || []);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update labels" });
    }
  }
);

export default router;
