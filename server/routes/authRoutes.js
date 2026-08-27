const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { registerSchema, forgotPasswordSchema, resetPasswordSchema } = require("../validators/authValidator");
const { sendMail } = require("../utils/email");
const logActivity = require("../utils/activityLogger");
const { registerLimiter, forgotPasswordLimiter } = require("../middleware/ratelimiter");

const router = express.Router();

// ============================
// REGISTER USER
// ============================
router.post("/register", registerLimiter, async (req, res) => {
    try {
        // Validate request body with Zod
        const result = registerSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: "Invalid input",
                errors: result.error.flatten().fieldErrors
            });
        }

        const { name, email, password } = result.data;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                message: "User already exists with this email address"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user as verified (no OTP verification needed)
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            verified: true
        });

        // Log registration activity
        await logActivity({
            user: user._id,
            action: "REGISTER",
            req,
            status: "SUCCESS"
        });

        res.status(201).json({
            message: "Registration successful! You can now log in.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                verified: user.verified
            }
        });

    } catch (error) {
        console.error("REGISTER ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// ============================
// REQUEST PASSWORD RESET (TOKEN BASED)
// ============================
router.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
    try {
        const result = forgotPasswordSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: "Invalid input",
                errors: result.error.flatten().fieldErrors
            });
        }

        const { email } = result.data;
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(200).json({
                message: "If that email is registered, a password reset link has been sent."
            });
        }

        // Generate a secure random token for password recovery
        const resetToken = crypto.randomBytes(32).toString("hex");
        user.resetPasswordToken = resetToken;
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins expiry
        await user.save();

        // Build reset link
        const frontendUrl = process.env.FRONTEND_URL
            ? process.env.FRONTEND_URL.split(",")[0].trim()
            : "http://localhost:5173";
        const resetLink = `${frontendUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`;

        await sendMail({
            to: user.email,
            subject: "Your SecureShare Password Reset Link",
            text: `You requested a password reset. Click this link to set a new password: ${resetLink}. It will expire in 15 minutes.`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2>SecureShare Password Reset</h2>
                    <p>You requested a password reset. Click the button below to set a new password:</p>
                    <div style="text-align: center; margin: 20px 0;">
                        <a href="${resetLink}" style="background: #6366f1; color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                            Reset Password
                        </a>
                    </div>
                    <p style="font-size: 12px; color: #888;">Or copy and paste this link: ${resetLink}</p>
                    <p>This link will expire in 15 minutes.</p>
                    <p>If you did not request this, please ignore this email.</p>
                </div>
            `
        });

        res.status(200).json({
            message: "If that email is registered, a password reset link has been sent."
        });

    } catch (error) {
        console.error("FORGOT PASSWORD ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// ============================
// RESET PASSWORD (TOKEN BASED)
// ============================
router.post("/reset-password", async (req, res) => {
    try {
        const result = resetPasswordSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: "Invalid input",
                errors: result.error.flatten().fieldErrors
            });
        }

        const { email, token, password } = result.data;
        const user = await User.findOne({
            email,
            resetPasswordToken: token,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired reset link"
            });
        }

        // Hash new password
        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save();

        res.status(200).json({
            message: "Password reset successfully! You can now log in."
        });

    } catch (error) {
        console.error("RESET PASSWORD ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

module.exports = router;