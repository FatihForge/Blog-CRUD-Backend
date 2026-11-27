const { z } = require("zod");
const { objectIdSchema, paginationQuerySchema } = require("./commonValidator");

const createBlogSchema = {
    body: z
        .object({
            title: z.string().trim().min(5).max(150),
            summary: z.string().trim().max(300).optional(),
            content: z.string().trim().min(20),
            coverImage: z
                .string()
                .trim()
                .url("Cover image must be a valid URL")
                .or(z.literal(""))
                .optional(),
            category: objectIdSchema.nullable().optional(),
            tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
            status: z.enum(["draft", "published"]).optional(),
        })
        .strict(),
};

const updateBlogSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            title: z.string().trim().min(5).max(150).optional(),
            summary: z.string().trim().max(300).optional(),
            content: z.string().trim().min(20).optional(),
            coverImage: z
                .string()
                .trim()
                .url("Cover image must be a valid URL")
                .or(z.literal(""))
                .optional(),
            category: objectIdSchema.nullable().optional(),
            tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
            status: z.enum(["draft", "published", "archived"]).optional(),
        })
        .strict()
        .refine((data) => Object.keys(data).length > 0, {
            message: "At least one field must be provided for update",
        }),
};

const updateBlogStatusSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            status: z.enum(["draft", "published", "archived"]),
        })
        .strict(),
};

const blogIdParamSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
};

const listBlogsQuerySchema = {
    query: paginationQuerySchema.extend({
        q: z.string().trim().max(100).optional(),
        category: z.string().trim().optional(),
        tag: z.string().trim().optional(),
        author: objectIdSchema.optional(),
        featured: z.enum(["true", "false"]).optional(),
        sort: z
            .enum([
                "-publishedAt",
                "publishedAt",
                "-createdAt",
                "createdAt",
                "-views",
                "-likesCount",
            ])
            .optional(),
    }),
};

const myBlogsQuerySchema = {
    query: paginationQuerySchema.extend({
        status: z.enum(["draft", "published", "archived"]).optional(),
    }),
};

module.exports = {
    createBlogSchema,
    updateBlogSchema,
    updateBlogStatusSchema,
    blogIdParamSchema,
    listBlogsQuerySchema,
    myBlogsQuerySchema,
};
