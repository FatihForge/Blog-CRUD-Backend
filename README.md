# Blog Platform Backend (RBAC + Security + Swagger)

A complete, production-structured RESTful Blog Backend built with **Node.js**, **Express 5**, **MongoDB**, **Mongoose**, **Zod**, **JWT Authentication**, **Role-Based Access Control (`user`, `writer`, `admin`)**, and **Swagger (OpenAPI 3.0)** documentation.

## Features

- **Authentication & Session Security**
  - User registration (`user` role enforced by default) and login with `bcryptjs` password hashing.
  - Short-lived JWT Access Tokens + rotating Refresh Tokens (stored as SHA-256 hashes in MongoDB and HTTP-only cookies).
  - Refresh token reuse detection (automatically revokes all sessions on suspected token theft).
  - Account lockout after 5 consecutive failed login attempts (15 minutes).
  - `logout`, `logout-all` (token version bump), and `change-password` (invalidates old tokens).
- **Role-Based Access Control (RBAC)**
  - **`user` (Reader):** Read published blogs, search/filter, like, bookmark, comment/reply, edit/delete own comments, manage own profile, and request upgrade to `writer`.
  - **`writer`:** All `user` capabilities plus creating blogs, saving drafts, publishing/archiving, and updating/deleting their **own** blogs.
  - **`admin`:** Full platform governance — manage categories, approve/reject writer requests, change user roles, activate/deactivate accounts, view all blogs (draft/published/archived), feature blogs, moderate comments/blogs, and view platform stats.
- **Security Hardening**
  - `helmet` security headers (with CSP tuned separately for Swagger UI).
  - Strict `cors` origin allowlist.
  - Express 5–safe NoSQL injection & prototype pollution sanitization (`$` / `.` key stripping) + `<script>` stripping.
  - `zod` `.strict()` validation on request `body`, `params`, and `query` (prevents mass assignment).
  - `express-rate-limit` for global API traffic and stricter limits on auth endpoints.
  - Ownership checks (IDOR protection) across blogs, comments, and profiles.
- **Swagger / OpenAPI 3.0 Documentation**
  - Interactive Swagger UI at `http://localhost:5000/api-docs`
  - Raw OpenAPI JSON spec at `http://localhost:5000/api-docs.json`

## Project Structure

```text
Blog-CRUD-Backend/
├── config/
│   ├── db.js                 # MongoDB connection & graceful disconnect
│   ├── env.js                # Environment validation & typed config
│   └── swagger.js            # OpenAPI 3.0.3 specification
├── controllers/
│   ├── adminController.js
│   ├── authController.js
│   ├── blogController.js
│   ├── categoryController.js
│   ├── commentController.js
│   └── userController.js
├── middlewares/
│   ├── authMiddleware.js     # JWT verification, tokenVersion & passwordChangedAt checks
│   ├── errorMiddleware.js    # Centralized error & 404 handlers
│   ├── rateLimitMiddleware.js
│   ├── roleMiddleware.js     # RBAC authorize(...roles)
│   ├── sanitizeMiddleware.js # NoSQL injection & XSS payload sanitization
│   └── validateMiddleware.js # Zod request validation
├── models/
│   ├── blog.js
│   ├── category.js
│   ├── comment.js
│   └── user.js
├── routes/
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   ├── blogRoutes.js
│   ├── categoryRoutes.js
│   ├── commentRoutes.js
│   ├── index.js
│   └── userRoutes.js
├── scripts/
│   └── seed.js               # Creates demo admin, writer, reader, categories & sample blog
├── tests/
│   └── api.test.js           # Integration tests (Node test runner + Supertest)
├── utils/
│   ├── ApiError.js
│   ├── ApiResponse.js
│   ├── asyncHandler.js
│   ├── jwt.js
│   ├── pagination.js
│   └── slugify.js
├── validators/
│   ├── adminValidator.js
│   ├── authValidator.js
│   ├── blogValidator.js
│   ├── categoryValidator.js
│   ├── commentValidator.js
│   ├── commonValidator.js
│   └── userValidator.js
├── .env.example
├── .gitignore
├── app.js                    # Express app setup & middleware pipeline
├── package.json
└── server.js                 # Server startup & graceful shutdown
```

## Setup & Running Locally

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your `MONGO_URI` and strong random secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.

### 3. Seed Demo Accounts & Sample Data (Optional)

```bash
npm run seed
```

Default seeded accounts (configurable via `.env`):
- **Admin:** `admin@bloghub.local` / `Admin@123456`
- **Writer:** `writer@bloghub.local` / `Writer@123456`
- **Reader (`user`):** `reader@bloghub.local` / `Reader@123456`

### 4. Start the Server

```bash
npm start
# or for development auto-reload:
npm run dev
```

- Base URL: `http://localhost:5000`
- API v1 Base: `http://localhost:5000/api/v1`
- Swagger UI: `http://localhost:5000/api-docs`
- Health Check: `http://localhost:5000/api/v1/health`

### 5. Run Automated Tests

```bash
npm test
```

## API Route Summary (`/api/v1`)

| Group | Base Path | Highlights |
|---|---|---|
| Health | `/api/v1/health` | Server & MongoDB status |
| Auth | `/api/v1/auth` | `register`, `login`, `refresh-token`, `logout`, `logout-all`, `change-password` |
| Users | `/api/v1/users` | `me` (GET/PATCH/DELETE), `me/writer-request`, `me/bookmarks`, `:id/profile` |
| Categories | `/api/v1/categories` | Public list; Admin create/update/delete |
| Blogs | `/api/v1/blogs` | Public list/search/filter & read by ID/slug; Writer/Admin CRUD & publish; Likes & Bookmarks |
| Comments | `/api/v1/blogs/:blogId/comments`, `/api/v1/comments` | Public list; Auth create/reply; Owner edit; Owner/BlogOwner/Admin delete |
| Admin | `/api/v1/admin` | Stats, users management, role & status updates, writer request approvals, all blogs, featuring |

## License

Licensed under the [Apache License 2.0](LICENSE).
