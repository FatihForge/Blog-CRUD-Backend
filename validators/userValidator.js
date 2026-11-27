const { z } = require("zod");
const { objectIdSchema } = require("./commonValidator");

const updateProfileSchema = {
    body: z
        .object({
            name: z.string().trim().min(2).max(80).optional(),
            bio: z.string().trim().max(500).optional(),
            avatar: z
                .string()
                .trim()
                .url("Avatar must be a valid URL")
                .or(z.literal(""))
                .optional(),
        })
        .strict()
        .refine((data) => Object.keys(data).length > 0, {
            message: "At least one profile field must be provided",
        }),
};

const writerRequestSchema = {
    body: z
        .object({
            reason: z
                .string()
                .trim()
                .min(10, "Please provide at least 10 characters explaining why you want to become a writer")
                .max(500),
        })
        .strict(),
};

const userIdParamSchema = {
    params: z.object({
        id: objectIdSchema,
    }),
};

module.exports = {
    updateProfileSchema,
    writerRequestSchema,
    userIdParamSchema,
};
