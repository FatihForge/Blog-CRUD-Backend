const { z } = require("zod");
const { passwordSchema } = require("./commonValidator");

const registerSchema = {
    body: z
        .object({
            name: z.string().trim().min(2).max(80),
            email: z.string().trim().email("Invalid email address").toLowerCase(),
            password: passwordSchema,
            bio: z.string().trim().max(500).optional(),
        })
        .strict(),
};

const loginSchema = {
    body: z
        .object({
            email: z.string().trim().email("Invalid email address").toLowerCase(),
            password: z.string().min(1, "Password is required"),
        })
        .strict(),
};

const refreshTokenSchema = {
    body: z
        .object({
            refreshToken: z.string().min(1).optional(),
        })
        .strict(),
};

const changePasswordSchema = {
    body: z
        .object({
            currentPassword: z.string().min(1, "Current password is required"),
            newPassword: passwordSchema,
        })
        .strict(),
};

module.exports = {
    registerSchema,
    loginSchema,
    refreshTokenSchema,
    changePasswordSchema,
};
