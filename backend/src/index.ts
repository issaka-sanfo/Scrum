import express from "express";
import cors from "cors";
import { createServer } from "http";
import { config } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { initSocket } from "./socket";

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import taskRoutes from "./routes/tasks";
import sprintRoutes from "./routes/sprints";
import labelRoutes from "./routes/labels";
import notificationRoutes from "./routes/notifications";

const app = express();
const server = createServer(app);

// Middleware
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());

// Init WebSocket
initSocket(server);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/sprints", sprintRoutes);
app.use("/api/labels", labelRoutes);
app.use("/api/notifications", notificationRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

server.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});

export default app;
