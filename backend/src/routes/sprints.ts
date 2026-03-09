import { Router, Response } from "express";
import { body, param } from "express-validator";
import prisma from "../config/database";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { AuthRequest } from "../types";
import { getIO } from "../socket";

const router = Router();
router.use(authenticate);

// List sprints for a project
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.query.projectId as string;
    if (!projectId) {
      res.status(400).json({ error: "projectId is required" });
      return;
    }

    const sprints = await prisma.sprint.findMany({
      where: { projectId },
      include: {
        tasks: {
          select: { id: true, status: true, storyPoints: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const sprintsWithStats = sprints.map((sprint) => {
      const totalPoints = sprint.tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      const completedPoints = sprint.tasks
        .filter((t) => t.status === "DONE")
        .reduce((sum, t) => sum + (t.storyPoints || 0), 0);

      return {
        ...sprint,
        totalTasks: sprint.tasks.length,
        completedTasks: sprint.tasks.filter((t) => t.status === "DONE").length,
        totalPoints,
        completedPoints,
      };
    });

    res.json(sprintsWithStats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch sprints" });
  }
});

// Create sprint
router.post(
  "/",
  [
    body("name").trim().isLength({ min: 1, max: 100 }),
    body("projectId").isUUID(),
    body("goal").optional().trim(),
    body("startDate").optional().isISO8601(),
    body("endDate").optional().isISO8601(),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, projectId, goal, startDate, endDate } = req.body;

      const sprint = await prisma.sprint.create({
        data: {
          name,
          projectId,
          goal,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        },
      });

      res.status(201).json(sprint);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create sprint" });
    }
  }
);

// Start sprint
router.patch(
  "/:id/start",
  param("id").isUUID(),
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const sprint = await prisma.sprint.findUnique({ where: { id: req.params.id as string } });
      if (!sprint) {
        res.status(404).json({ error: "Sprint not found" });
        return;
      }

      // Check for existing active sprint
      const activeSprint = await prisma.sprint.findFirst({
        where: { projectId: sprint.projectId, status: "ACTIVE" },
      });
      if (activeSprint) {
        res.status(400).json({ error: "Another sprint is already active" });
        return;
      }

      const updated = await prisma.sprint.update({
        where: { id: req.params.id as string },
        data: {
          status: "ACTIVE",
          startDate: sprint.startDate || new Date(),
          endDate: sprint.endDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 2 weeks default
        },
      });

      getIO().to(`project:${sprint.projectId}`).emit("sprint:started", updated);
      res.json(updated);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to start sprint" });
    }
  }
);

// Complete sprint
router.patch(
  "/:id/complete",
  param("id").isUUID(),
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const sprint = await prisma.sprint.findUnique({
        where: { id: req.params.id as string },
        include: { tasks: true },
      });

      if (!sprint) {
        res.status(404).json({ error: "Sprint not found" });
        return;
      }

      // Move incomplete tasks back to backlog (no sprint)
      const incompleteTasks = sprint.tasks.filter((t) => t.status !== "DONE");
      if (incompleteTasks.length > 0) {
        await prisma.task.updateMany({
          where: { id: { in: incompleteTasks.map((t) => t.id) } },
          data: { sprintId: null },
        });
      }

      const updated = await prisma.sprint.update({
        where: { id: req.params.id as string },
        data: { status: "COMPLETED" },
      });

      getIO().to(`project:${sprint.projectId}`).emit("sprint:completed", updated);
      res.json({
        sprint: updated,
        completedTasks: sprint.tasks.filter((t) => t.status === "DONE").length,
        movedToBacklog: incompleteTasks.length,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to complete sprint" });
    }
  }
);

// Sprint burndown data
router.get(
  "/:id/burndown",
  param("id").isUUID(),
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const sprint = await prisma.sprint.findUnique({
        where: { id: req.params.id as string },
        include: {
          tasks: {
            include: {
              activities: {
                where: { action: "moved" },
                orderBy: { createdAt: "asc" },
              },
            },
          },
        },
      });

      if (!sprint || !sprint.startDate || !sprint.endDate) {
        res.status(404).json({ error: "Sprint not found or not started" });
        return;
      }

      const totalPoints = sprint.tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      const start = new Date(sprint.startDate);
      const end = new Date(sprint.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

      const burndownData: { date: string; ideal: number; actual: number }[] = [];
      const dailyBurn = totalPoints / days;

      for (let i = 0; i <= days; i++) {
        const date = new Date(start);
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split("T")[0];

        // Calculate completed points as of this date
        let completedPoints = 0;
        for (const task of sprint.tasks) {
          const doneActivity = task.activities.find(
            (a) => a.details?.includes("DONE") && new Date(a.createdAt) <= date
          );
          if (doneActivity || (task.status === "DONE" && new Date(task.updatedAt) <= date)) {
            completedPoints += task.storyPoints || 0;
          }
        }

        burndownData.push({
          date: dateStr,
          ideal: Math.max(0, totalPoints - dailyBurn * i),
          actual: totalPoints - completedPoints,
        });
      }

      res.json({ totalPoints, burndownData });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to generate burndown" });
    }
  }
);

// Velocity data (completed points per sprint)
router.get("/velocity/:projectId", param("projectId").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    const sprints = await prisma.sprint.findMany({
      where: { projectId: req.params.projectId as string, status: "COMPLETED" },
      include: {
        tasks: { select: { status: true, storyPoints: true } },
      },
      orderBy: { endDate: "asc" },
      take: 10,
    });

    const velocityData = sprints.map((s) => ({
      name: s.name,
      committed: s.tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0),
      completed: s.tasks
        .filter((t) => t.status === "DONE")
        .reduce((sum, t) => sum + (t.storyPoints || 0), 0),
    }));

    const avgVelocity =
      velocityData.length > 0
        ? velocityData.reduce((sum, v) => sum + v.completed, 0) / velocityData.length
        : 0;

    res.json({ velocityData, avgVelocity });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch velocity" });
  }
});

export default router;
