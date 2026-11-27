const { z } = require("zod");
const { objectIdSchema } = require("./commonValidator");

const createCategorySchema = {
    body: z
        .object({
            name: z.string().trim().min(2).max(60),
            description: z.string().trim().max(250).optional(),
        })
        .strict(),
};

const updateCategorySchema = {
    params: z.object({
        id: objectIdSchema,
    }),
    body: z
        .object({
            name: z.string().trim().min(2).max(60).optional(),
            description: z.string().trim().max(250).optional(),
        })
        .strict()
        .refine((data) => Object.keys(data).length > 0, {
            message: "At least one category field must be provided",
        }),
};

const categoryIdParamSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
};

module.exports = {
    createCategorySchema,
    updateCategorySchema,
    categoryIdParamSchema,
};
