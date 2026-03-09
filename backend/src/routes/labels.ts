import { Router, Response } from "express";
import { body, param } from "express-validator";
import prisma from "../config/database";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { AuthRequest } from "../types";

const router = Router();
router.use(authenticate);

// Get labels for a project
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.query.projectId as string;
    if (!projectId) {
      res.status(400).json({ error: "projectId is required" });
      return;
    }

    const labels = await prisma.label.findMany({
      where: { projectId },
      include: { _count: { select: { tasks: true } } },
    });

    res.json(labels);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch labels" });
  }
});

// Create label
router.post(
  "/",
  [
    body("name").trim().isLength({ min: 1, max: 50 }),
    body("color").matches(/^#[0-9a-fA-F]{6}$/),
    body("projectId").isUUID(),
  ],
  validate,
  async (req: AuthRequest, res: Response) => {
    try {
      const label = await prisma.label.create({
        data: {
          name: req.body.name,
          color: req.body.color,
          projectId: req.body.projectId,
        },
      });
      res.status(201).json(label);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create label" });
    }
  }
);

// Delete label
router.delete("/:id", param("id").isUUID(), validate, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.label.delete({ where: { id: req.params.id as string } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete label" });
  }
});

export default router;
