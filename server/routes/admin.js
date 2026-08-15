const express = require("express");
const User = require("../models/User");
const File = require("../models/File");
const ActivityLog = require("../models/ActivityLog");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const logActivity = require("../utils/activityLogger");

const router = express.Router();

// Apply auth and admin checks globally to all endpoints in this file
router.use(authMiddleware);
router.use(adminMiddleware);

// ============================
// GET ALL USERS
// ============================
router.get("/users", async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (error) {
        console.error("ADMIN GET USERS ERROR:", error);
        res.status(500).json({ message: "Could not fetch users" });
    }
});

// ============================
// TOGGLE BLOCK USER
// ============================
router.put("/users/:id/block", async (req, res) => {
    try {
        const targetUserId = req.params.id;

        if (targetUserId === req.user.id) {
            return res.status(400).json({
                message: "You cannot block yourself"
            });
        }

        const user = await User.findById(targetUserId);
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        user.blocked = !user.blocked;
        await user.save();

        res.status(200).json({
            message: `User successfully ${user.blocked ? 'blocked' : 'unblocked'}`,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                blocked: user.blocked
            }
        });

    } catch (error) {
        console.error("ADMIN BLOCK USER ERROR:", error);
        res.status(500).json({ message: "Could not toggle block status" });
    }
});

// ============================
// DELETE USER
// ============================
router.delete("/users/:id", async (req, res) => {
    try {
        const targetUserId = req.params.id;

        if (targetUserId === req.user.id) {
            return res.status(400).json({
                message: "You cannot delete yourself"
            });
        }

        const user = await User.findById(targetUserId);
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        await User.findByIdAndDelete(targetUserId);

        // Optionally clean up files owned by this user
        // const userFiles = await File.find({ owner: targetUserId });
        // (If delete logic is extended here, we could also call cloudinary to destroy them)
        // For safety, we delete MongoDB metadata
        await File.deleteMany({ owner: targetUserId });

        res.status(200).json({
            message: "User and their uploaded files metadata deleted successfully"
        });

    } catch (error) {
        console.error("ADMIN DELETE USER ERROR:", error);
        res.status(500).json({ message: "Could not delete user" });
    }
});

// ============================
// GET ALL FILES (METADATA)
// ============================
router.get("/files", async (req, res) => {
    try {
        const files = await File.find()
            .populate("owner", "name email")
            .sort({ createdAt: -1 });
        res.status(200).json(files);
    } catch (error) {
        console.error("ADMIN GET FILES ERROR:", error);
        res.status(500).json({ message: "Could not fetch files" });
    }
});

// ============================
// GET STORAGE STATISTICS
// ============================
router.get("/storage", async (req, res) => {
    try {
        const totalFiles = await File.countDocuments({});
        const totalUsers = await User.countDocuments({});
        
        const sizeAggregate = await File.aggregate([
            { $group: { _id: null, totalSize: { $sum: "$size" } } }
        ]);

        const totalBytes = sizeAggregate.length > 0 ? sizeAggregate[0].totalSize : 0;

        res.status(200).json({
            totalFiles,
            totalUsers,
            totalBytes
        });
    } catch (error) {
        console.error("ADMIN GET STORAGE ERROR:", error);
        res.status(500).json({ message: "Could not calculate storage statistics" });
    }
});

// ============================
// GET SECURITY LOGS
// ============================
router.get("/logs", async (req, res) => {
    try {
        const logs = await ActivityLog.find()
            .populate("user", "name email")
            .populate("file", "originalName")
            .sort({ createdAt: -1 })
            .limit(100); // Send last 100 logs
        res.status(200).json(logs);
    } catch (error) {
        console.error("ADMIN GET LOGS ERROR:", error);
        res.status(500).json({ message: "Could not retrieve activity logs" });
    }
});

module.exports = router;
