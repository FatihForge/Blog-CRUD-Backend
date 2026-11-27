process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../app");
const { connectDB, disconnectDB } = require("../config/db");
const User = require("../models/user");
const Blog = require("../models/blog");
const Category = require("../models/category");
const Comment = require("../models/comment");

const runId = Date.now();
const testEmails = {
    reader: `reader_${runId}@test.local`,
    writer2: `writer2_${runId}@test.local`,
    admin: `admin_${runId}@test.local`,
};

describe("Blog Platform API Integration Tests", () => {
    let readerToken;
    let readerRefreshToken;
    let readerId;

    let writer2Token;
    let adminToken;
    let adminId;

    let categoryId;
    let blogId;
    let blogSlug;
    let commentId;

    before(async () => {
        await connectDB();

        const adminUser = await User.create({
            name: "Test Admin",
            email: testEmails.admin,
            password: "AdminPassword123",
            role: "admin",
        });
        adminId = adminUser._id.toString();

        const loginRes = await request(app).post("/api/v1/auth/login").send({
            email: testEmails.admin,
            password: "AdminPassword123",
        });
        assert.equal(loginRes.status, 200);
        adminToken = loginRes.body.data.accessToken;
    });

    after(async () => {
        const users = await User.find({
            email: { $in: Object.values(testEmails) },
        }).select("_id");
        const userIds = users.map((u) => u._id);

        const blogs = await Blog.find({ author: { $in: userIds } }).select("_id");
        const blogIds = blogs.map((b) => b._id);

        await Promise.all([
            Comment.deleteMany({ $or: [{ author: { $in: userIds } }, { blog: { $in: blogIds } }] }),
            Blog.deleteMany({ _id: { $in: blogIds } }),
            Category.deleteMany({ createdBy: { $in: userIds } }),
            User.deleteMany({ _id: { $in: userIds } }),
        ]);

        await disconnectDB();
    });

    it("GET / and /api/v1/health and /api-docs.json respond properly", async () => {
        const rootRes = await request(app).get("/");
        assert.equal(rootRes.status, 200);
        assert.equal(rootRes.body.success, true);

        const healthRes = await request(app).get("/api/v1/health");
        assert.equal(healthRes.status, 200);
        assert.equal(healthRes.body.data.database, "connected");

        const swaggerJsonRes = await request(app).get("/api-docs.json");
        assert.equal(swaggerJsonRes.status, 200);
        assert.equal(swaggerJsonRes.body.openapi, "3.0.3");

        const swaggerUiRes = await request(app).get("/api-docs/");
        assert.equal(swaggerUiRes.status, 200);
        assert.match(swaggerUiRes.text, /swagger-ui/i);
    });

    it("rejects role escalation on register and registers default user", async () => {
        const tamperRes = await request(app).post("/api/v1/auth/register").send({
            name: "Hacker",
            email: testEmails.reader,
            password: "StrongPassword123",
            role: "admin",
        });
        assert.equal(tamperRes.status, 400);

        const regRes = await request(app).post("/api/v1/auth/register").send({
            name: "Test Reader",
            email: testEmails.reader,
            password: "StrongPassword123",
            bio: "Enjoys reading tech blogs",
        });
        assert.equal(regRes.status, 201);
        assert.equal(regRes.body.data.user.role, "user");
        readerToken = regRes.body.data.accessToken;
        readerRefreshToken = regRes.body.data.refreshToken;
        readerId = regRes.body.data.user.id;
    });

    it("rotates refresh tokens and revokes sessions on reuse detection", async () => {
        const refreshRes = await request(app)
            .post("/api/v1/auth/refresh-token")
            .send({ refreshToken: readerRefreshToken });
        assert.equal(refreshRes.status, 200);
        const newAccess = refreshRes.body.data.accessToken;
        const newRefresh = refreshRes.body.data.refreshToken;
        assert.ok(newAccess);
        assert.notEqual(newRefresh, readerRefreshToken);

        // Reuse old rotated token -> should fail and revoke session
        const reuseRes = await request(app)
            .post("/api/v1/auth/refresh-token")
            .send({ refreshToken: readerRefreshToken });
        assert.equal(reuseRes.status, 401);

        // Re-login to obtain a clean valid token
        const loginRes = await request(app).post("/api/v1/auth/login").send({
            email: testEmails.reader,
            password: "StrongPassword123",
        });
        assert.equal(loginRes.status, 200);
        readerToken = loginRes.body.data.accessToken;
        readerRefreshToken = loginRes.body.data.refreshToken;
    });

    it("enforces RBAC: user cannot create blogs or access admin routes", async () => {
        const blogAttempt = await request(app)
            .post("/api/v1/blogs")
            .set("Authorization", `Bearer ${readerToken}`)
            .send({
                title: "Unauthorized Blog Attempt",
                content: "This content is at least twenty characters long.",
            });
        assert.equal(blogAttempt.status, 403);

        const adminAttempt = await request(app)
            .get("/api/v1/admin/stats")
            .set("Authorization", `Bearer ${readerToken}`);
        assert.equal(adminAttempt.status, 403);
    });

    it("allows user to request writer role and admin to approve", async () => {
        const reqRes = await request(app)
            .post("/api/v1/users/me/writer-request")
            .set("Authorization", `Bearer ${readerToken}`)
            .send({ reason: "I want to publish Node.js security tutorials." });
        assert.equal(reqRes.status, 200);
        assert.equal(reqRes.body.data.writerRequest.status, "pending");

        const approveRes = await request(app)
            .patch(`/api/v1/admin/writer-requests/${readerId}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ decision: "approved" });
        assert.equal(approveRes.status, 200);
        assert.equal(approveRes.body.data.user.role, "writer");
    });

    it("allows admin to manage categories and writer to create & publish blogs", async () => {
        const catRes = await request(app)
            .post("/api/v1/categories")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ name: `Security_${runId}`, description: "Web security topics" });
        assert.equal(catRes.status, 201);
        categoryId = catRes.body.data.category._id;

        // Create draft blog
        const createRes = await request(app)
            .post("/api/v1/blogs")
            .set("Authorization", `Bearer ${readerToken}`)
            .send({
                title: "Securing Express 5 APIs",
                content:
                    "Securing Express 5 requires validation, rate limiting, helmet headers, and JWT rotation.",
                category: categoryId,
                tags: ["express", "security"],
                status: "draft",
            });
        assert.equal(createRes.status, 201);
        blogId = createRes.body.data.blog._id;
        blogSlug = createRes.body.data.blog.slug;

        // Public cannot see draft
        const publicDraftRes = await request(app).get(`/api/v1/blogs/${blogId}`);
        assert.equal(publicDraftRes.status, 404);

        // Publish blog
        const pubRes = await request(app)
            .patch(`/api/v1/blogs/${blogId}/status`)
            .set("Authorization", `Bearer ${readerToken}`)
            .send({ status: "published" });
        assert.equal(pubRes.status, 200);
        assert.equal(pubRes.body.data.blog.status, "published");

        // Public can view by slug
        const publicGetRes = await request(app).get(`/api/v1/blogs/${blogSlug}`);
        assert.equal(publicGetRes.status, 200);
        assert.equal(publicGetRes.body.data.blog.views, 1);
    });

    it("prevents IDOR: another writer cannot edit or delete someone else's blog", async () => {
        const w2Reg = await request(app).post("/api/v1/auth/register").send({
            name: "Second Writer",
            email: testEmails.writer2,
            password: "StrongPassword123",
        });
        assert.equal(w2Reg.status, 201);
        const w2Id = w2Reg.body.data.user.id;
        writer2Token = w2Reg.body.data.accessToken;

        await request(app)
            .patch(`/api/v1/admin/users/${w2Id}/role`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ role: "writer" });

        const editAttempt = await request(app)
            .patch(`/api/v1/blogs/${blogId}`)
            .set("Authorization", `Bearer ${writer2Token}`)
            .send({ title: "Hijacked Title" });
        assert.equal(editAttempt.status, 403);

        const delAttempt = await request(app)
            .delete(`/api/v1/blogs/${blogId}`)
            .set("Authorization", `Bearer ${writer2Token}`);
        assert.equal(delAttempt.status, 403);
    });

    it("supports likes, bookmarks, and nested comments", async () => {
        const likeRes = await request(app)
            .post(`/api/v1/blogs/${blogId}/like`)
            .set("Authorization", `Bearer ${writer2Token}`);
        assert.equal(likeRes.status, 200);
        assert.equal(likeRes.body.data.liked, true);
        assert.equal(likeRes.body.data.likesCount, 1);

        const bmRes = await request(app)
            .post(`/api/v1/blogs/${blogId}/bookmark`)
            .set("Authorization", `Bearer ${writer2Token}`);
        assert.equal(bmRes.status, 200);
        assert.equal(bmRes.body.data.bookmarked, true);

        const commentRes = await request(app)
            .post(`/api/v1/blogs/${blogId}/comments`)
            .set("Authorization", `Bearer ${writer2Token}`)
            .send({ content: "Awesome post!" });
        assert.equal(commentRes.status, 201);
        commentId = commentRes.body.data.comment._id;

        const editCommentRes = await request(app)
            .patch(`/api/v1/comments/${commentId}`)
            .set("Authorization", `Bearer ${writer2Token}`)
            .send({ content: "Awesome post! Updated." });
        assert.equal(editCommentRes.status, 200);
        assert.equal(editCommentRes.body.data.comment.isEdited, true);

        const listCommentsRes = await request(app).get(
            `/api/v1/blogs/${blogId}/comments`
        );
        assert.equal(listCommentsRes.status, 200);
        assert.equal(listCommentsRes.body.data.comments.length, 1);
    });

    it("blocks NoSQL injection keys and allows admin stats", async () => {
        const nosqlRes = await request(app)
            .post("/api/v1/auth/login")
            .send({
                email: { $ne: "" },
                password: "StrongPassword123",
            });
        assert.equal(nosqlRes.status, 400);

        const statsRes = await request(app)
            .get("/api/v1/admin/stats")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(statsRes.status, 200);
        assert.ok(Array.isArray(statsRes.body.data.usersByRole));
    });

    it("invalidates old access tokens after password change", async () => {
        const changeRes = await request(app)
            .patch("/api/v1/auth/change-password")
            .set("Authorization", `Bearer ${readerToken}`)
            .send({
                currentPassword: "StrongPassword123",
                newPassword: "NewStrongPassword123",
            });
        assert.equal(changeRes.status, 200);

        const oldTokenRes = await request(app)
            .get("/api/v1/users/me")
            .set("Authorization", `Bearer ${readerToken}`);
        assert.equal(oldTokenRes.status, 401);

        const newTokenRes = await request(app)
            .get("/api/v1/users/me")
            .set("Authorization", `Bearer ${changeRes.body.data.accessToken}`);
        assert.equal(newTokenRes.status, 200);
    });
});
