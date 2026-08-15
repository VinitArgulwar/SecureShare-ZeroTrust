const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const logActivity = require("../utils/activityLogger");
const { loginSchema } = require("../validators/authValidator");
const { sendMail } = require("../utils/email");
const { loginLimiter } = require("../middleware/ratelimiter");
const jwt = require("jsonwebtoken");

const router = express.Router();

// Generate a 6-digit numeric OTP
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// ============================
// LOGIN USER (STAGE 1: credentials, generates OTP)
// ============================
router.post("/login", loginLimiter, async (req, res) => {
    try {
        // Validate request body with Zod
        const result = loginSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: "Invalid input",
                errors: result.error.flatten().fieldErrors
            });
        }

        const { email, password } = result.data;
        const user = await User.findOne({ email });

        if (!user) {
            await logActivity({
                user: null,
                action: "FAILED_LOGIN",
                req,
                status: "FAILED"
            });
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.blocked) {
            await logActivity({
                user: user._id,
                action: "FAILED_LOGIN",
                req,
                status: "FAILED"
            });
            return res.status(403).json({
                message: "Your account is blocked. Please contact support."
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            await logActivity({
                user: user._id,
                action: "FAILED_LOGIN",
                req,
                status: "FAILED"
            });
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Enforce email verification check
        if (!user.verified) {
            await logActivity({
                user: user._id,
                action: "FAILED_LOGIN",
                req,
                status: "FAILED"
            });
            return res.status(401).json({
                message: "Please verify your email address before logging in.",
                unverified: true
            });
        }

        // Bypassing 2FA OTP for simplified login
        // Sign JWT
        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        await logActivity({
            user: user._id,
            action: "LOGIN",
            req,
            status: "SUCCESS"
        });

        res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                verified: user.verified
            }
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

module.exports = router;