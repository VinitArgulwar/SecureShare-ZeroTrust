const { z } = require("zod");

const registerSchema = z.object({
    name: z.string().min(1, "Name is required").trim(),
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    password: z.string().min(8, "Password must be at least 8 characters long")
});

const loginSchema = z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    password: z.string().min(1, "Password is required")
});

const forgotPasswordSchema = z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase()
});

const resetPasswordSchema = z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    token: z.string().min(1, "Reset token is required"),
    password: z.string().min(8, "Password must be at least 8 characters long")
});

module.exports = {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema
};
