# ScrumBoard - Agile Project Management

A full-stack Scrum/Kanban board application built with React, Node.js, PostgreSQL, and WebSockets.

## Features

- **Kanban Board** — Drag-and-drop tasks across 6 columns (Backlog → Done)
- **Sprint Management** — Create, start, and complete sprints
- **Agile Metrics** — Burndown charts, velocity tracking
- **Real-time Updates** — WebSocket-powered live collaboration
- **Dark/Light Mode** — Full theme support
- **Authentication** — JWT-based auth with role-based access
- **Comments & Activity** — Full collaboration support
- **Search & Filters** — Filter by status, priority, assignee, label, sprint

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, TailwindCSS, @dnd-kit, Recharts |
| Backend | Node.js, Express, Socket.io |
| Database | PostgreSQL 16, Prisma ORM |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Containers | Docker, Docker Compose |

## Quick Start with Docker

```bash
docker-compose up --build
```

Then open **http://localhost:3000**

## Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| alice@example.com | password123 | Admin |
| bob@example.com | password123 | Member |
| charlie@example.com | password123 | Member |

## Local Development (without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 16+

### Backend

```bash
cd backend
cp .env.example .env  # Edit DATABASE_URL if needed
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000**

## Project Structure

```
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   ├── seed.ts                # Demo data
│   │   └── migrations/
│   └── src/
│       ├── index.ts               # Express server entry
│       ├── config/                 # DB + env config
│       ├── middleware/             # Auth, validation, errors
│       ├── routes/                 # REST API routes
│       │   ├── auth.ts
│       │   ├── projects.ts
│       │   ├── tasks.ts
│       │   ├── sprints.ts
│       │   ├── labels.ts
│       │   └── notifications.ts
│       ├── socket/                 # WebSocket setup
│       └── types/
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── App.tsx                 # Routes
        ├── main.tsx                # Entry point
        ├── components/
        │   ├── Auth/               # Login, Register
        │   ├── Board/              # Kanban board, columns, cards
        │   ├── Charts/             # Burndown, Velocity
        │   ├── Common/             # Avatar, Modal, PriorityBadge
        │   ├── Layout/             # Sidebar, Header, AppLayout
        │   ├── Search/
        │   └── Task/               # Task detail, create modals
        ├── contexts/               # Auth, Theme providers
        ├── hooks/                  # Data fetching hooks
        ├── pages/                  # Page components
        ├── services/               # API client, Socket.io
        ├── styles/                 # Tailwind CSS
        └── types/                  # TypeScript types
```

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user

### Projects
- `GET /api/projects` — List user's projects
- `POST /api/projects` — Create project
- `GET /api/projects/:id` — Get project
- `PUT /api/projects/:id` — Update project
- `DELETE /api/projects/:id` — Delete project
- `POST /api/projects/:id/members` — Add member
- `GET /api/projects/:id/stats` — Dashboard stats

### Tasks
- `GET /api/tasks?projectId=...` — List tasks (with filters)
- `POST /api/tasks` — Create task
- `GET /api/tasks/:id` — Get task detail
- `PUT /api/tasks/:id` — Update task
- `PATCH /api/tasks/:id/move` — Move task (drag & drop)
- `DELETE /api/tasks/:id` — Delete task
- `POST /api/tasks/:id/comments` — Add comment
- `PUT /api/tasks/:id/labels` — Update labels

### Sprints
- `GET /api/sprints?projectId=...` — List sprints
- `POST /api/sprints` — Create sprint
- `PATCH /api/sprints/:id/start` — Start sprint
- `PATCH /api/sprints/:id/complete` — Complete sprint
- `GET /api/sprints/:id/burndown` — Burndown data
- `GET /api/sprints/velocity/:projectId` — Velocity data

### Notifications
- `GET /api/notifications` — Get notifications
- `PATCH /api/notifications/:id/read` — Mark as read
- `PATCH /api/notifications/read-all` — Mark all read

## Example API Requests

```bash
# Register
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}'

# Create task (use token from login response)
curl -X POST http://localhost:4000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"title":"New Task","projectId":"<PROJECT_ID>","priority":"HIGH","storyPoints":3}'

# Move task
curl -X PATCH http://localhost:4000/api/tasks/<TASK_ID>/move \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"status":"IN_PROGRESS","position":0}'
```
