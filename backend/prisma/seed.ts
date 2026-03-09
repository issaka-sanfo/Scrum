import { PrismaClient, TaskStatus, Priority, SprintStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Check if already seeded
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log("Database already seeded, skipping.");
    return;
  }

  console.log("Seeding database...");

  const password = await bcrypt.hash("password123", 12);

  // Create users
  const [alice, bob, charlie] = await Promise.all([
    prisma.user.create({
      data: { email: "alice@example.com", password, name: "Alice Johnson", avatar: null },
    }),
    prisma.user.create({
      data: { email: "bob@example.com", password, name: "Bob Smith", avatar: null },
    }),
    prisma.user.create({
      data: { email: "charlie@example.com", password, name: "Charlie Davis", avatar: null },
    }),
  ]);

  // Create project
  const project = await prisma.project.create({
    data: {
      name: "Scrum Board App",
      key: "SBA",
      description: "The agile scrum board application we are building",
      members: {
        createMany: {
          data: [
            { userId: alice.id, role: "ADMIN" },
            { userId: bob.id, role: "MEMBER" },
            { userId: charlie.id, role: "MEMBER" },
          ],
        },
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
  });

  const labels = await prisma.label.findMany({ where: { projectId: project.id } });
  const featureLabel = labels.find((l) => l.name === "Feature")!;
  const bugLabel = labels.find((l) => l.name === "Bug")!;
  const enhLabel = labels.find((l) => l.name === "Enhancement")!;

  // Create sprints
  const sprint1 = await prisma.sprint.create({
    data: {
      name: "Sprint 1 - Foundation",
      goal: "Set up project infrastructure and core features",
      projectId: project.id,
      status: SprintStatus.COMPLETED,
      startDate: new Date("2026-02-01"),
      endDate: new Date("2026-02-14"),
    },
  });

  const sprint2 = await prisma.sprint.create({
    data: {
      name: "Sprint 2 - Board Features",
      goal: "Implement kanban board and drag-and-drop",
      projectId: project.id,
      status: SprintStatus.ACTIVE,
      startDate: new Date("2026-02-15"),
      endDate: new Date("2026-02-28"),
    },
  });

  const sprint3 = await prisma.sprint.create({
    data: {
      name: "Sprint 3 - Polish",
      goal: "Add metrics, charts, and polish the UI",
      projectId: project.id,
      status: SprintStatus.PLANNING,
    },
  });

  // Create tasks
  const taskDefs: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: Priority;
    assigneeId: string;
    sprintId: string;
    storyPoints: number;
    labelIds: string[];
  }[] = [
    {
      title: "Set up project repository",
      description: "Initialize monorepo with backend and frontend packages",
      status: "DONE",
      priority: "HIGH",
      assigneeId: alice.id,
      sprintId: sprint1.id,
      storyPoints: 3,
      labelIds: [featureLabel.id],
    },
    {
      title: "Design database schema",
      description: "Create Prisma schema with all entities:\n- Users\n- Projects\n- Tasks\n- Sprints\n- Comments",
      status: "DONE",
      priority: "CRITICAL",
      assigneeId: alice.id,
      sprintId: sprint1.id,
      storyPoints: 5,
      labelIds: [featureLabel.id],
    },
    {
      title: "Implement authentication API",
      description: "JWT-based auth with login, register, and token refresh",
      status: "DONE",
      priority: "HIGH",
      assigneeId: bob.id,
      sprintId: sprint1.id,
      storyPoints: 5,
      labelIds: [featureLabel.id],
    },
    {
      title: "Create kanban board UI",
      description: "Build the main board view with columns for each status.\nSupport drag and drop with @dnd-kit.",
      status: "IN_PROGRESS",
      priority: "CRITICAL",
      assigneeId: alice.id,
      sprintId: sprint2.id,
      storyPoints: 8,
      labelIds: [featureLabel.id],
    },
    {
      title: "Implement drag and drop",
      description: "Use @dnd-kit/core and @dnd-kit/sortable for smooth DnD",
      status: "CODE_REVIEW",
      priority: "HIGH",
      assigneeId: bob.id,
      sprintId: sprint2.id,
      storyPoints: 5,
      labelIds: [featureLabel.id, enhLabel.id],
    },
    {
      title: "Task detail modal",
      description: "Show full task details in a modal with edit capabilities",
      status: "TODO",
      priority: "HIGH",
      assigneeId: charlie.id,
      sprintId: sprint2.id,
      storyPoints: 5,
      labelIds: [featureLabel.id],
    },
    {
      title: "Fix task ordering bug",
      description: "Tasks lose their position when moved between columns",
      status: "TODO",
      priority: "HIGH",
      assigneeId: bob.id,
      sprintId: sprint2.id,
      storyPoints: 3,
      labelIds: [bugLabel.id],
    },
    {
      title: "Add sprint burndown chart",
      description: "Implement burndown chart using Recharts library",
      status: "BACKLOG",
      priority: "MEDIUM",
      assigneeId: charlie.id,
      sprintId: sprint3.id,
      storyPoints: 5,
      labelIds: [featureLabel.id],
    },
    {
      title: "Implement velocity chart",
      description: "Show velocity trend across completed sprints",
      status: "BACKLOG",
      priority: "MEDIUM",
      assigneeId: alice.id,
      sprintId: sprint3.id,
      storyPoints: 5,
      labelIds: [featureLabel.id],
    },
    {
      title: "Add real-time notifications",
      description: "WebSocket-based notifications when tasks are updated",
      status: "TESTING",
      priority: "MEDIUM",
      assigneeId: bob.id,
      sprintId: sprint2.id,
      storyPoints: 5,
      labelIds: [enhLabel.id],
    },
    {
      title: "Implement dark mode",
      description: "Add dark/light theme toggle with Tailwind CSS dark mode",
      status: "BACKLOG",
      priority: "LOW",
      assigneeId: charlie.id,
      sprintId: sprint3.id,
      storyPoints: 3,
      labelIds: [enhLabel.id],
    },
    {
      title: "Write API documentation",
      description: "Document all REST endpoints with example requests/responses",
      status: "BACKLOG",
      priority: "LOW",
      assigneeId: alice.id,
      sprintId: sprint3.id,
      storyPoints: 3,
      labelIds: [labels.find((l) => l.name === "Documentation")!.id],
    },
  ];

  for (let i = 0; i < taskDefs.length; i++) {
    const { labelIds, ...taskData } = taskDefs[i];
    const task = await prisma.task.create({
      data: {
        ...taskData,
        creatorId: alice.id,
        projectId: project.id,
        position: i,
        labels: {
          createMany: { data: labelIds.map((id) => ({ labelId: id })) },
        },
      },
    });

    // Add some comments
    if (i < 3) {
      await prisma.comment.create({
        data: {
          taskId: task.id,
          userId: bob.id,
          content: "Looks good! Ready for review.",
        },
      });
    }

    // Add activity
    await prisma.activity.create({
      data: {
        taskId: task.id,
        userId: alice.id,
        action: "created",
        details: `Created task "${taskData.title}"`,
      },
    });
  }

  // Create a second project
  await prisma.project.create({
    data: {
      name: "Mobile App",
      key: "MOB",
      description: "React Native mobile application",
      members: {
        createMany: {
          data: [
            { userId: alice.id, role: "ADMIN" },
            { userId: charlie.id, role: "MEMBER" },
          ],
        },
      },
      labels: {
        createMany: {
          data: [
            { name: "Bug", color: "#ef4444" },
            { name: "Feature", color: "#3b82f6" },
            { name: "iOS", color: "#a855f7" },
            { name: "Android", color: "#22c55e" },
          ],
        },
      },
    },
  });

  console.log("Seed completed!");
  console.log("Demo accounts:");
  console.log("  alice@example.com / password123");
  console.log("  bob@example.com / password123");
  console.log("  charlie@example.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
