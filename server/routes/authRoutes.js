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

// Generate a 6-digit numeric OTP
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// ============================
// REGISTER USER (INSTANT CREATION)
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
        
        // Generate a 6-digit verification OTP
        const otp = generateOTP();
        const otpExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours expiry
        
        // Create user as unverified
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            verified: false,
            verificationOTP: otp,
            verificationOTPExpires: otpExpires
        });

        console.log(`[DEBUG] Registration OTP for ${email} is: ${otp}`);

        // Log registration activity
        await logActivity({
            user: user._id,
            action: "REGISTER",
            req,
            status: "SUCCESS"
        });

        // Send verification email
        await sendMail({
            to: user.email,
            subject: "Verify your SecureShare Account",
            text: `Welcome to SecureShare! Your email verification OTP code is: ${otp}. It will expire in 24 hours.`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2>Welcome to SecureShare!</h2>
                    <p>Thank you for registering. Please enter the verification OTP code below to activate your account:</p>
                    <div style="background: #f1f5f9; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 5px; border-radius: 8px; margin: 20px 0; color: #6366f1;">
                        ${otp}
                    </div>
                    <p>This code will expire in 24 hours.</p>
                    <p>If you did not create this account, please ignore this email.</p>
                </div>
            `
        });

        res.status(201).json({
            message: "Registration successful! Please check your email for the verification code.",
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
// VERIFY EMAIL (OTP) - BACKWARD COMPATIBILITY
// ============================
router.post("/verify-email", async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP code are required"
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                message: "User not found"
            });
        }

        if (user.verified) {
            return res.status(200).json({
                message: "Email is already verified. You can log in."
            });
        }

        // Validate OTP
        if (
            user.verificationOTP !== otp || 
            !user.verificationOTPExpires || 
            user.verificationOTPExpires < new Date()
        ) {
            await logActivity({
                user: user._id,
                action: "FAILED_LOGIN",
                req,
                status: "FAILED"
            });
            return res.status(400).json({
                message: "Invalid or expired OTP code"
            });
        }

        user.verified = true;
        user.verificationOTP = null;
        user.verificationOTPExpires = null;
        await user.save();

        res.status(200).json({
            message: "Email verified successfully! You can now log in."
        });

    } catch (error) {
        console.error("VERIFY EMAIL ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// ============================
// RESEND VERIFICATION OTP
// ============================
router.post("/resend-verification", async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                message: "User not found"
            });
        }

        if (user.verified) {
            return res.status(400).json({
                message: "Email is already verified. You can log in."
            });
        }

        // Generate new OTP
        const otp = generateOTP();
        user.verificationOTP = otp;
        user.verificationOTPExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
        await user.save();

        console.log(`[DEBUG] Resend OTP for ${email} is: ${otp}`);

        await sendMail({
            to: user.email,
            subject: "Verify your SecureShare Account",
            text: `Your new email verification OTP code is: ${otp}. It will expire in 24 hours.`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2>Verify your SecureShare Account</h2>
                    <p>You requested a new verification code. Please enter the OTP code below to activate your account:</p>
                    <div style="background: #f1f5f9; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 5px; border-radius: 8px; margin: 20px 0; color: #6366f1;">
                        ${otp}
                    </div>
                    <p>This code will expire in 24 hours.</p>
                    <p>If you did not request this, please ignore this email.</p>
                </div>
            `
        });

        res.status(200).json({
            message: "Verification OTP code has been resent to your email address."
        });

    } catch (error) {
        console.error("RESEND VERIFICATION ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// ============================
// VERIFY 2FA OTP (LOGIN COMPLETION)
// ============================
router.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP code are required"
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                message: "User not found"
            });
        }

        if (user.blocked) {
            return res.status(403).json({
                message: "Your account is blocked. Please contact support."
            });
        }

        // Validate OTP
        if (
            user.loginOTP !== otp || 
            !user.loginOTPExpires || 
            user.loginOTPExpires < new Date()
        ) {
            await logActivity({
                user: user._id,
                action: "FAILED_LOGIN",
                req,
                status: "FAILED"
            });
            return res.status(400).json({
                message: "Invalid or expired login OTP"
            });
        }

        // Clear login OTP
        user.loginOTP = null;
        user.loginOTPExpires = null;
        await user.save();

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
        console.error("VERIFY LOGIN OTP ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// ============================
// REQUEST PASSWORD RESET (OTP BASED)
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
                message: "If that email is registered, a password reset OTP code has been sent."
            });
        }

        // Generate 6-digit OTP for password recovery
        const otp = generateOTP();
        user.resetPasswordToken = otp;
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins expiry
        await user.save();

        await sendMail({
            to: user.email,
            subject: "Your SecureShare Password Reset OTP",
            text: `You requested a password reset. Your recovery OTP code is: ${otp}. It will expire in 15 minutes.`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2>SecureShare Password Reset</h2>
                    <p>You requested a password reset. Please enter the recovery OTP code below to set a new password:</p>
                    <div style="background: #f1f5f9; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 5px; border-radius: 8px; margin: 20px 0; color: #6366f1;">
                        ${otp}
                    </div>
                    <p>This code will expire in 15 minutes.</p>
                    <p>If you did not request this, please ignore this email.</p>
                </div>
            `
        });

        res.status(200).json({
            message: "If that email is registered, a password reset OTP code has been sent."
        });

    } catch (error) {
        console.error("FORGOT PASSWORD ERROR:", error);
        res.status(500).json({
            message: "Server error"
        });
    }
});

// ============================
// RESET PASSWORD (OTP BASED)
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

        const { email, otp, password } = result.data;
        const user = await User.findOne({
            email,
            resetPasswordToken: otp,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired recovery OTP code"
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