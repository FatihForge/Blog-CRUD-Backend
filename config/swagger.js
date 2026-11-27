const env = require("./env");

const swaggerSpec = {
    openapi: "3.0.3",
    info: {
        title: "Blog Platform API (RBAC + Security)",
        version: "1.0.0",
        description:
            "Complete RESTful Blog Backend with JWT Access/Refresh Token Authentication, Role-Based Access Control (user, writer, admin), Categories, Comments, Likes, Bookmarks, and Security Hardening.",
    },
    servers: [
        {
            url: "/",
            description: "Current server",
        },
        {
            url: `http://localhost:${env.port}`,
            description: "Local development server",
        },
    ],
    tags: [
        { name: "Health", description: "Server and database health status" },
        { name: "Auth", description: "Authentication, tokens, and password management" },
        { name: "Users", description: "User profile, writer onboarding, and bookmarks" },
        { name: "Categories", description: "Blog categories (public read, admin manage)" },
        { name: "Blogs", description: "Blog CRUD, publishing workflow, likes, and bookmarks" },
        { name: "Comments", description: "Nested comments on published blogs" },
        { name: "Admin", description: "Admin dashboard, user moderation, and writer approvals" },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Paste your JWT Access Token here",
            },
        },
        schemas: {
            ErrorResponse: {
                type: "object",
                properties: {
                    success: { type: "boolean", example: false },
                    message: { type: "string", example: "Validation failed" },
                    errors: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                location: { type: "string", example: "body" },
                                field: { type: "string", example: "email" },
                                message: { type: "string", example: "Invalid email address" },
                            },
                        },
                    },
                },
            },
            UserSummary: {
                type: "object",
                properties: {
                    id: { type: "string", example: "67a1b2c3d4e5f67890123456" },
                    name: { type: "string", example: "Sultan Ahmed" },
                    email: { type: "string", example: "sultan@example.com" },
                    role: { type: "string", enum: ["user", "writer", "admin"] },
                    bio: { type: "string" },
                    avatar: { type: "string" },
                    isActive: { type: "boolean", example: true },
                },
            },
            RegisterInput: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                    name: { type: "string", example: "Ali Khan" },
                    email: { type: "string", format: "email", example: "ali@example.com" },
                    password: { type: "string", example: "StrongPass123" },
                    bio: { type: "string", example: "Tech reader and enthusiast" },
                },
            },
            LoginInput: {
                type: "object",
                required: ["email", "password"],
                properties: {
                    email: { type: "string", format: "email", example: "ali@example.com" },
                    password: { type: "string", example: "StrongPass123" },
                },
            },
            CreateBlogInput: {
                type: "object",
                required: ["title", "content"],
                properties: {
                    title: { type: "string", example: "Mastering Express 5 Security" },
                    summary: {
                        type: "string",
                        example: "A practical guide to securing Node.js and Express 5 APIs.",
                    },
                    content: {
                        type: "string",
                        example:
                            "Security in Express 5 requires proper validation, rate limiting, JWT rotation, and NoSQL sanitization...",
                    },
                    coverImage: {
                        type: "string",
                        example: "https://images.example.com/express-security.png",
                    },
                    category: {
                        type: "string",
                        nullable: true,
                        example: "67a1b2c3d4e5f67890123456",
                    },
                    tags: {
                        type: "array",
                        items: { type: "string" },
                        example: ["nodejs", "express", "security"],
                    },
                    status: {
                        type: "string",
                        enum: ["draft", "published"],
                        default: "draft",
                    },
                },
            },
            UpdateBlogInput: {
                type: "object",
                properties: {
                    title: { type: "string" },
                    summary: { type: "string" },
                    content: { type: "string" },
                    coverImage: { type: "string" },
                    category: { type: "string", nullable: true },
                    tags: { type: "array", items: { type: "string" } },
                    status: { type: "string", enum: ["draft", "published", "archived"] },
                },
            },
            CreateCategoryInput: {
                type: "object",
                required: ["name"],
                properties: {
                    name: { type: "string", example: "Backend Engineering" },
                    description: {
                        type: "string",
                        example: "APIs, databases, security, and distributed systems",
                    },
                },
            },
            CreateCommentInput: {
                type: "object",
                required: ["content"],
                properties: {
                    content: { type: "string", example: "Great breakdown of JWT rotation!" },
                    parentComment: {
                        type: "string",
                        nullable: true,
                        example: null,
                    },
                },
            },
        },
        responses: {
            Unauthorized: {
                description: "Authentication required or token invalid",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                    },
                },
            },
            Forbidden: {
                description: "Insufficient role or ownership permissions",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                    },
                },
            },
            NotFound: {
                description: "Requested resource not found",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                    },
                },
            },
            BadRequest: {
                description: "Validation or malformed input error",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                    },
                },
            },
        },
    },
    paths: {
        "/api/v1/health": {
            get: {
                tags: ["Health"],
                summary: "Health check",
                responses: {
                    200: { description: "API and database status" },
                },
            },
        },
        "/api/v1/auth/register": {
            post: {
                tags: ["Auth"],
                summary: "Register a new user account (default role: user)",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/RegisterInput" },
                        },
                    },
                },
                responses: {
                    201: { description: "User registered and tokens issued" },
                    400: { $ref: "#/components/responses/BadRequest" },
                    409: { description: "Email already exists" },
                },
            },
        },
        "/api/v1/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Authenticate with email and password",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/LoginInput" },
                        },
                    },
                },
                responses: {
                    200: { description: "Login successful" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    423: { description: "Account temporarily locked" },
                },
            },
        },
        "/api/v1/auth/refresh-token": {
            post: {
                tags: ["Auth"],
                summary: "Rotate refresh token and get a new access token",
                requestBody: {
                    required: false,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    refreshToken: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Tokens rotated successfully" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                },
            },
        },
        "/api/v1/auth/logout": {
            post: {
                tags: ["Auth"],
                summary: "Logout current session",
                requestBody: {
                    required: false,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    refreshToken: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Logged out" },
                },
            },
        },
        "/api/v1/auth/logout-all": {
            post: {
                tags: ["Auth"],
                summary: "Revoke all active sessions for the current user",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "All sessions revoked" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                },
            },
        },
        "/api/v1/auth/change-password": {
            patch: {
                tags: ["Auth"],
                summary: "Change password and revoke old sessions",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["currentPassword", "newPassword"],
                                properties: {
                                    currentPassword: { type: "string" },
                                    newPassword: { type: "string", example: "NewStrongPass123" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Password updated" },
                    400: { $ref: "#/components/responses/BadRequest" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                },
            },
        },
        "/api/v1/users/me": {
            get: {
                tags: ["Users"],
                summary: "Get current authenticated user profile",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "Current user profile" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                },
            },
            patch: {
                tags: ["Users"],
                summary: "Update current user profile (name, bio, avatar)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    name: { type: "string" },
                                    bio: { type: "string" },
                                    avatar: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Profile updated" },
                    400: { $ref: "#/components/responses/BadRequest" },
                },
            },
            delete: {
                tags: ["Users"],
                summary: "Deactivate own account",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "Account deactivated" },
                },
            },
        },
        "/api/v1/users/me/writer-request": {
            post: {
                tags: ["Users"],
                summary: "Submit request to upgrade role from user to writer",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["reason"],
                                properties: {
                                    reason: {
                                        type: "string",
                                        example: "I write technical articles on Node.js and databases.",
                                    },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Request submitted" },
                    400: { $ref: "#/components/responses/BadRequest" },
                    409: { description: "Pending request already exists" },
                },
            },
        },
        "/api/v1/users/me/bookmarks": {
            get: {
                tags: ["Users"],
                summary: "List bookmarked published blogs",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "Bookmarked blogs" },
                },
            },
        },
        "/api/v1/users/{id}/profile": {
            get: {
                tags: ["Users"],
                summary: "View public author profile and published blogs",
                parameters: [
                    {
                        name: "id",
                        in: "path",
                        required: true,
                        schema: { type: "string" },
                    },
                ],
                responses: {
                    200: { description: "Public user profile" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/categories": {
            get: {
                tags: ["Categories"],
                summary: "List all blog categories",
                responses: {
                    200: { description: "Category list" },
                },
            },
            post: {
                tags: ["Categories"],
                summary: "Create a category (Admin only)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/CreateCategoryInput" },
                        },
                    },
                },
                responses: {
                    201: { description: "Category created" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    409: { description: "Category already exists" },
                },
            },
        },
        "/api/v1/categories/{id}": {
            patch: {
                tags: ["Categories"],
                summary: "Update a category (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/CreateCategoryInput" },
                        },
                    },
                },
                responses: {
                    200: { description: "Category updated" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
            delete: {
                tags: ["Categories"],
                summary: "Delete a category (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Category deleted" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/blogs": {
            get: {
                tags: ["Blogs"],
                summary: "List published blogs with search, filters, and pagination",
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                    { name: "q", in: "query", schema: { type: "string" }, description: "Search keyword" },
                    { name: "category", in: "query", schema: { type: "string" }, description: "Category ID or slug" },
                    { name: "tag", in: "query", schema: { type: "string" } },
                    { name: "author", in: "query", schema: { type: "string" } },
                    { name: "featured", in: "query", schema: { type: "string", enum: ["true", "false"] } },
                    {
                        name: "sort",
                        in: "query",
                        schema: {
                            type: "string",
                            enum: ["-publishedAt", "publishedAt", "-createdAt", "createdAt", "-views", "-likesCount"],
                        },
                    },
                ],
                responses: {
                    200: { description: "Paginated published blogs" },
                },
            },
            post: {
                tags: ["Blogs"],
                summary: "Create a new blog (Writer or Admin)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/CreateBlogInput" },
                        },
                    },
                },
                responses: {
                    201: { description: "Blog created" },
                    400: { $ref: "#/components/responses/BadRequest" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
        },
        "/api/v1/blogs/my-blogs": {
            get: {
                tags: ["Blogs"],
                summary: "List current writer/admin's own blogs (draft, published, archived)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                    { name: "status", in: "query", schema: { type: "string", enum: ["draft", "published", "archived"] } },
                ],
                responses: {
                    200: { description: "Author's blogs" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
        },
        "/api/v1/blogs/{idOrSlug}": {
            get: {
                tags: ["Blogs"],
                summary: "Get a blog by ID or slug (drafts visible only to owner/admin)",
                security: [{ bearerAuth: [] }, {}],
                parameters: [
                    { name: "idOrSlug", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Blog details" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/blogs/{id}": {
            patch: {
                tags: ["Blogs"],
                summary: "Update a blog (Owner Writer or Admin)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/UpdateBlogInput" },
                        },
                    },
                },
                responses: {
                    200: { description: "Blog updated" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
            delete: {
                tags: ["Blogs"],
                summary: "Delete a blog and its comments (Owner Writer or Admin)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Blog deleted" },
                    403: { $ref: "#/components/responses/Forbidden" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/blogs/{id}/status": {
            patch: {
                tags: ["Blogs"],
                summary: "Change blog publish status (Owner Writer or Admin)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["status"],
                                properties: {
                                    status: { type: "string", enum: ["draft", "published", "archived"] },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Status updated" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
        },
        "/api/v1/blogs/{id}/like": {
            post: {
                tags: ["Blogs"],
                summary: "Toggle like on a published blog",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Like toggled" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/blogs/{id}/bookmark": {
            post: {
                tags: ["Blogs"],
                summary: "Toggle bookmark on a published blog",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Bookmark toggled" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/blogs/{blogId}/comments": {
            get: {
                tags: ["Comments"],
                summary: "List comments for a blog",
                parameters: [
                    { name: "blogId", in: "path", required: true, schema: { type: "string" } },
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                ],
                responses: {
                    200: { description: "Paginated comments" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
            post: {
                tags: ["Comments"],
                summary: "Add a comment or reply to a published blog",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "blogId", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/CreateCommentInput" },
                        },
                    },
                },
                responses: {
                    201: { description: "Comment added" },
                    401: { $ref: "#/components/responses/Unauthorized" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
        },
        "/api/v1/comments/{id}": {
            patch: {
                tags: ["Comments"],
                summary: "Edit your own comment",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["content"],
                                properties: { content: { type: "string" } },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Comment updated" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
            delete: {
                tags: ["Comments"],
                summary: "Delete a comment (Comment Owner, Blog Owner, or Admin)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Comment deleted" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
        },
        "/api/v1/admin/stats": {
            get: {
                tags: ["Admin"],
                summary: "Get platform statistics (Admin only)",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "Platform dashboard metrics" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
        },
        "/api/v1/admin/users": {
            get: {
                tags: ["Admin"],
                summary: "List all users with filters (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                    { name: "role", in: "query", schema: { type: "string", enum: ["user", "writer", "admin"] } },
                    { name: "isActive", in: "query", schema: { type: "string", enum: ["true", "false"] } },
                    { name: "q", in: "query", schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Users list" },
                    403: { $ref: "#/components/responses/Forbidden" },
                },
            },
        },
        "/api/v1/admin/users/{id}": {
            get: {
                tags: ["Admin"],
                summary: "Get a specific user by ID (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "User details" },
                    404: { $ref: "#/components/responses/NotFound" },
                },
            },
            delete: {
                tags: ["Admin"],
                summary: "Delete a user (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "User deleted" },
                    400: { $ref: "#/components/responses/BadRequest" },
                },
            },
        },
        "/api/v1/admin/users/{id}/role": {
            patch: {
                tags: ["Admin"],
                summary: "Update user role (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["role"],
                                properties: {
                                    role: { type: "string", enum: ["user", "writer", "admin"] },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "User role updated" },
                },
            },
        },
        "/api/v1/admin/users/{id}/status": {
            patch: {
                tags: ["Admin"],
                summary: "Activate or deactivate a user (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["isActive"],
                                properties: { isActive: { type: "boolean" } },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "User status updated" },
                },
            },
        },
        "/api/v1/admin/writer-requests": {
            get: {
                tags: ["Admin"],
                summary: "List writer role upgrade requests (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "status",
                        in: "query",
                        schema: { type: "string", enum: ["pending", "approved", "rejected"], default: "pending" },
                    },
                ],
                responses: {
                    200: { description: "Writer requests list" },
                },
            },
        },
        "/api/v1/admin/writer-requests/{userId}": {
            patch: {
                tags: ["Admin"],
                summary: "Approve or reject a user's writer request (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "userId", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["decision"],
                                properties: {
                                    decision: { type: "string", enum: ["approved", "rejected"] },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Writer request reviewed" },
                },
            },
        },
        "/api/v1/admin/blogs": {
            get: {
                tags: ["Admin"],
                summary: "List all blogs across all statuses (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                    { name: "status", in: "query", schema: { type: "string", enum: ["draft", "published", "archived"] } },
                    { name: "author", in: "query", schema: { type: "string" } },
                    { name: "q", in: "query", schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "All blogs" },
                },
            },
        },
        "/api/v1/admin/blogs/{id}/feature": {
            patch: {
                tags: ["Admin"],
                summary: "Feature or unfeature a blog (Admin only)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: "id", in: "path", required: true, schema: { type: "string" } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["isFeatured"],
                                properties: { isFeatured: { type: "boolean" } },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Blog feature flag updated" },
                },
            },
        },
    },
};

module.exports = swaggerSpec;
