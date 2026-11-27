# Blog Backend API

A modular, production-ready RESTful backend for a multi-user blogging platform built with **Node.js**, **Express 5**, **MongoDB**, and **Mongoose**.

---

## Core Features

### Blog Publishing & Content Management
- **Full CRUD & Publishing Workflow:** Create, edit, archive, and publish posts across `draft`, `published`, and `archived` states. Drafts remain private to the author and admins until published.
- **SEO-Friendly Slugs & Metadata:** Automatic unique slug generation, reading-time estimation, cover image support, summaries, categories, and normalized tags.
- **Search, Filtering & Pagination:** Query published posts by keyword (`q`), category (ID or slug), tag, author, featured status, and sort order (`-publishedAt`, `-views`, `-likesCount`) with paginated metadata.
- **View Tracking & Featured Posts:** Increments view counts on published reads and lets admins spotlight featured articles.

### Reader Engagement
- **Likes & Bookmarks:** Authenticated users can like/unlike posts and maintain a personal reading list of bookmarked articles.
- **Nested Comments:** Comment on published posts, reply to existing comments (`parentComment`), edit your own comments, and delete comments with proper ownership/moderation rules.

### Multi-Role User System (`user`, `writer`, `admin`)
- **Reader (`user`):** Browse published blogs, comment, like, bookmark, manage profile, and submit a writer upgrade request.
- **Writer (`writer`):** Draft, publish, update, archive, and delete their own blogs, plus view personal draft/published inventories.
- **Admin (`admin`):** Manage categories, review and approve/reject writer requests, update user roles or account status, moderate any post or comment, feature blogs, and view platform analytics.

---

## Technical & Security Highlights

- **Authentication & Sessions:** JWT access tokens paired with rotating refresh tokens (SHA-256 hashed in MongoDB + HTTP-only cookies), refresh-token reuse detection, 5-attempt login lockout, and session revocation on logout or password change.
- **Security Hardening:** Helmet HTTP headers, CORS origin allowlist, global & auth rate limiting, Express 5–compatible NoSQL/XSS input sanitization, IDOR ownership checks, and strict Zod request validation.
- **API Documentation:** Interactive OpenAPI 3.0 documentation via Swagger UI (`/api-docs`) and raw JSON spec (`/api-docs.json`).
- **Automated Testing:** Integration test suite powered by Node's built-in test runner and Supertest.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express 5
- **Database & ODM:** MongoDB, Mongoose 9
- **Validation & Security:** Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`
- **Documentation & Testing:** `swagger-ui-express`, OpenAPI 3.0.3, `node:test`, `supertest`

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and set your MongoDB connection string and JWT secrets:

```bash
cp .env.example .env
```

Required variables: `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (see [`.env.example`](.env.example) for all options).

### 3. Seed Demo Data (Optional)

Populate sample categories, a published post, and demo accounts for all three roles:

```bash
npm run seed
```

Default seeded credentials (configurable via `.env`):
- **Admin:** `admin@bloghub.local` / `Admin@123456`
- **Writer:** `writer@bloghub.local` / `Writer@123456`
- **User:** `reader@bloghub.local` / `Reader@123456`

### 4. Run the Server

```bash
npm start
# or for development with auto-reload:
npm run dev
```

- **Base URL:** `http://localhost:5000`
- **API Base:** `http://localhost:5000/api/v1`
- **API Docs (Swagger UI):** `http://localhost:5000/api-docs`
- **Health Check:** `http://localhost:5000/api/v1/health`

### 5. Run Tests

```bash
npm test
```

---

## API Endpoints (`/api/v1`)

| Module | Base Path | Key Operations |
|---|---|---|
| **Health** | `/api/v1/health` | Server & database connectivity check |
| **Auth** | `/api/v1/auth` | `register`, `login`, `refresh-token`, `logout`, `logout-all`, `change-password` |
| **Users** | `/api/v1/users` | `me` (`GET`/`PATCH`/`DELETE`), `me/writer-request`, `me/bookmarks`, `:id/profile` |
| **Categories** | `/api/v1/categories` | Public list; Admin create, update, delete |
| **Blogs** | `/api/v1/blogs` | Public feed & read by ID/slug; Writer/Admin CRUD & status; Likes & bookmarks |
| **Comments** | `/api/v1/blogs/:blogId/comments`, `/api/v1/comments` | List comments, add comment/reply, edit own comment, delete comment |
| **Admin** | `/api/v1/admin` | Platform stats, user/role/status management, writer request reviews, all blogs, featuring |

---

## Project Structure

```text
Blog-CRUD-Backend/
├── config/          # Environment validation, MongoDB connection, OpenAPI spec
├── controllers/     # Request handlers for auth, users, blogs, comments, categories, admin
├── middlewares/     # Auth, RBAC, Zod validation, sanitization, rate limiting, error handling
├── models/          # Mongoose schemas (User, Blog, Category, Comment)
├── routes/          # Modular Express v1 routers
├── scripts/         # Database seed script
├── tests/           # Integration tests
├── utils/           # Error/response helpers, JWT utilities, slug & pagination helpers
├── validators/      # Strict Zod input schemas
├── app.js           # Express app configuration & middleware pipeline
└── server.js        # Server startup & graceful shutdown
```

---

## License

This project is licensed under the [Apache License 2.0](LICENSE).
