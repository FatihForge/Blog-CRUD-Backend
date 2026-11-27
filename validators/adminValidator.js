const { z } = require("zod");
const { objectIdSchema, paginationQuerySchema } = require("./commonValidator");

const listAdminUsersSchema = {
    query: paginationQuerySchema.extend({
        role: z.enum(["user", "writer", "admin"]).optional(),
        isActive: z.enum(["true", "false"]).optional(),
        q: z.string().trim().max(100).optional(),
    }),
};

const updateUserRoleSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            role: z.enum(["user", "writer", "admin"]),
        })
        .strict(),
};

const updateUserStatusSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            isActive: z.boolean(),
        })
        .strict(),
};

const reviewWriterRequestSchema = {
    params: z.object({
        userId: objectIdSchema,
    }),
    body: z
        .object({
            decision: z.enum(["approved", "rejected"]),
        })
        .strict(),
};

const listAdminBlogsSchema = {
    query: paginationQuerySchema.extend({
        status: z.enum(["draft", "published", "archived"]).optional(),
        author: objectIdSchema.optional(),
        q: z.string().trim().max(100).optional(),
    }),
};

const toggleFeatureBlogSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            isFeatured: z.boolean(),
        })
        .strict(),
};

module.exports = {
    listAdminUsersSchema,
    updateUserRoleSchema,
    updateUserStatusSchema,
    reviewWriterRequestSchema,
    listAdminBlogsSchema,
    toggleFeatureBlogSchema,
};
