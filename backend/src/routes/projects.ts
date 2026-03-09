import { Router, Response } from "express";
import { body, param } from "express-validator";
import prisma from "../config/database";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { AuthRequest } from "../types";

const router = Router();
router.use(authenticate);

// List projects for current user
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      where: { members: { some: { userId: req.userId } } },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
        _count: { select: { tasks: true, sprints: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    res.json(projects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

// Create project
router.post(
  "/",
  [
    body("name").trim().isLength({ min: 1, max: 100 }),
    body("key").trim().isLength({ min: 2, max: 10 }).toUpperCase(),
    body("description").optional().trim(),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, key, description } = req.body;

      const existing = await prisma.project.findUnique({ where: { key } });
      if (existing) {
        res.status(409).json({ error: "Project key already exists" });
        return;
      }

      const project = await prisma.project.create({
        data: {
          name,
          key: key.toUpperCase(),
          description,
          members: {
            create: { userId: req.userId!, role: "ADMIN" },
          },
          labels: {
            createMany: {
              data: [
                { name: "Bug", color: "#ef4444" },
                { name: "Feature", color: "#3b82f6" },
                { name: "Enhancement", color: "#8b5cf6" },
                { name: "Documentation", color: "#06b6d4" },
                { name: "Tech Debt", color: "#f59e0b" },
              ],
            },
          },
        },
        include: {
          members: {
            include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
          },
          labels: true,
        },
      });

      res.status(201).json(project);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create project" });
    }
  }
);

// Get single project
router.get("/:id", param("id").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        id: req.params.id as string,
        members: { some: { userId: req.userId } },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
        labels: true,
        _count: { select: { tasks: true, sprints: true } },
      },
    });

    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    res.json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch project" });
  }
});

// Update project
router.put(
  "/:id",
  [
    param("id").isUUID(),
    body("name").optional().trim().isLength({ min: 1, max: 100 }),
    body("description").optional().trim(),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const membership = await prisma.projectMember.findFirst({
        where: { projectId: req.params.id as string, userId: req.userId, role: "ADMIN" },
      });
      if (!membership) {
        res.status(403).json({ error: "Admin access required" });
        return;
      }

      const project = await prisma.project.update({
        where: { id: req.params.id as string },
        data: {
          ...(req.body.name && { name: req.body.name }),
          ...(req.body.description !== undefined && { description: req.body.description }),
        },
      });

      res.json(project);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update project" });
    }
  }
);

// Delete project
router.delete("/:id", param("id").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    const membership = await prisma.projectMember.findFirst({
      where: { projectId: req.params.id as string, userId: req.userId, role: "ADMIN" },
    });
    if (!membership) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await prisma.project.delete({ where: { id: req.params.id as string } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete project" });
  }
});

// Add member
router.post(
  "/:id/members",
  [
    param("id").isUUID(),
    body("email").isEmail().normalizeEmail(),
    body("role").optional().isIn(["ADMIN", "MEMBER", "VIEWER"]),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const user = await prisma.user.findUnique({ where: { email: req.body.email } });
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const member = await prisma.projectMember.create({
        data: {
          userId: user.id,
          projectId: req.params.id as string,
          role: req.body.role || "MEMBER",
        },
        include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
      });

      res.status(201).json(member);
    } catch (err: any) {
      if (err.code === "P2002") {
        res.status(409).json({ error: "User is already a member" });
        return;
      }
      console.error(err);
      res.status(500).json({ error: "Failed to add member" });
    }
  }
);

// Dashboard stats
router.get("/:id/stats", param("id").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const [tasksByStatus, tasksByPriority, activeSprint, recentActivity] = await Promise.all([
      prisma.task.groupBy({
        by: ["status"],
        where: { projectId },
        _count: true,
      }),
      prisma.task.groupBy({
        by: ["priority"],
        where: { projectId },
        _count: true,
      }),
      prisma.sprint.findFirst({
        where: { projectId, status: "ACTIVE" },
        include: {
          tasks: { select: { id: true, status: true, storyPoints: true } },
        },
      }),
      prisma.activity.findMany({
        where: { task: { projectId } },
        include: {
          user: { select: { id: true, name: true, avatar: true } },
          task: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

    res.json({ tasksByStatus, tasksByPriority, activeSprint, recentActivity });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
