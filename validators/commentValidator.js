const { z } = require("zod");
const { objectIdSchema, paginationQuerySchema } = require("./commonValidator");

const createCommentSchema = {
    params: z.object({
        blogId: objectIdSchema,
    }),
    body: z
        .object({
            content: z.string().trim().min(1).max(1000),
            parentComment: objectIdSchema.nullable().optional(),
        })
        .strict(),
};

const listCommentsSchema = {
    params: z.object({
        blogId: objectIdSchema,
    }),
    query: paginationQuerySchema,
};

const updateCommentSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            content: z.string().trim().min(1).max(1000),
        })
        .strict(),
};

const commentIdParamSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
};

module.exports = {
    createCommentSchema,
    listCommentsSchema,
    updateCommentSchema,
    commentIdParamSchema,
};
