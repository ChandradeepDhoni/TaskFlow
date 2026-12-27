# TaskFlow – Smart Task & Team Management System

TaskFlow is a task and team management app built for an internship assessment. Users can create an account, organize their own work, assign a task to a teammate by name, and track status, priority, and due dates. The dashboard shows current task totals and recent work.

## Main features

- User registration, login, logout, and protected routes
- bcrypt password hashing and JWT bearer authentication
- Persistent MongoDB user, task, and revoked-session records
- Create, view, edit, and delete tasks
- Task title, description, assignee, status, priority, due date, and created date
- Search by title and filters for status, priority, and assignee
- Dashboard totals and recent tasks
- Responsive React interface with loading, empty, and error states

## Technologies

- React 18, JavaScript, Vite, and React Router
- CSS and Lucide icons
- Node.js and Express 5
- Mongoose and MongoDB Atlas
- bcryptjs, JSON Web Token, and dotenv

## Project structure

```text
TaskFlow/
├── README.md
├── .gitignore
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── security.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── RevokedToken.js
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── taskRoutes.js
│   ├── test/
│   │   ├── api.test.js
│   │   └── models.test.js
│   ├── utils/
│   │   ├── asyncHandler.js
│   │   └── taskSerializer.js
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/client.js
    │   ├── components/
    │   ├── context/AuthContext.jsx
    │   ├── pages/
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── styles.css
    ├── index.html
    ├── package.json
    ├── package-lock.json
    └── vite.config.js
```

## Prerequisites

- Node.js 20 or newer
- npm
- A MongoDB Atlas cluster and a database user with access to the app database

## Install and configure

Install each package from its own folder:

```bash
cd backend
npm ci
```

```bash
cd frontend
npm ci
```

Create `backend/.env` by copying `backend/.env.example`. Replace the MongoDB URI placeholders locally. Configure Atlas Network Access to allow the machine running the backend and give the database user only the database permissions it needs. Do not commit `.env` or share the URI.

The backend loads `backend/.env` at startup and connects before it begins listening. `MONGO_URI` is required. `MONGO_DB_NAME` is optional and defaults to the database name in the URI. For deployments, set `JWT_SECRET` to at least 32 securely generated random bytes and store it in the deployment secret store. Generate a 32-byte value with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`; the command prints a 64-character hex string representing 32 random bytes. Never commit or share the generated value. For local development, `JWT_SECRET` may be left blank; the backend then generates a random 32-byte key for that server run, so tokens do not remain valid after a restart.

**Current database limitation:** The MongoDB Atlas connection currently fails during the TLS handshake. Successful database connectivity and end-to-end MongoDB integration have not been verified.

## Start the application

Start the backend in one terminal:

```bash
cd backend
npm start
```

The API listens at `http://localhost:5000` after a successful MongoDB connection.

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173`. Vite forwards `/api` requests to the local Express server.

## API endpoints

All request and response bodies use JSON. Task routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | API health message |
| `POST` | `/api/auth/register` | Register with `name`, `email`, and `password` |
| `POST` | `/api/auth/login` | Login with `email` and `password` |
| `POST` | `/api/auth/logout` | Revoke the current token in MongoDB |
| `GET` | `/api/auth/me` | Get the signed-in user |
| `POST` | `/api/tasks` | Create a task |
| `GET` | `/api/tasks` | List tasks; supports `search`, `status`, `priority`, and `assignedTo` |
| `GET` | `/api/tasks/:id` | Get one task |
| `PUT` | `/api/tasks/:id` | Update task fields |
| `PATCH` | `/api/tasks/:id` | Partially update task fields |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `GET` | `/api/tasks/dashboard` | Get dashboard statistics |

Task statuses are `To Do`, `In Progress`, and `Completed`. Priorities are `Low`, `Medium`, and `High`. Due dates use `YYYY-MM-DD` format.

## Authentication and data security

Passwords are hashed with bcrypt. The password hash is excluded from normal user queries and is never returned by the API. Task documents reference their owner through a MongoDB `userId`; all task reads and writes are scoped to the authenticated user. Logout stores a hash of the JWT in MongoDB until the token expires, rather than storing the raw token.

The backend does not print the MongoDB URI or raw driver connection errors. `.env` files, dependency folders, build output, logs, and coverage output are ignored by Git.

## Database and testing notes

Users, tasks, and revoked token hashes are stored in MongoDB, so they persist across server restarts. Task assignees are currently free-text names; there is no team-member directory yet.

Run the default model tests with:

```bash
cd backend
npm test
```

The API integration test writes and cleans up records in a separate test database. To enable it, set `MONGO_TEST_URI` in `backend/.env` to a MongoDB connection for test use, then run:

```bash
npm run test:db
```

`MONGO_TEST_DB_NAME` defaults to `taskflow_test`. The integration test skips when `MONGO_TEST_URI` is not set. Never point it at a database containing data you need to keep.

Build the frontend with:

```bash
cd frontend
npm run build
```
