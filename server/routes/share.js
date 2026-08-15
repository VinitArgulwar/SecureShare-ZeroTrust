const express = require("express");
const axios = require("axios");

const Permission = require("../models/Permission");
const File = require("../models/File");
const User = require("../models/User");

const authMiddleware = require("../middleware/authMiddleware");
const logActivity = require("../utils/activityLogger");
const { shareSchema } = require("../validators/shareValidator");
const { decryptBuffer } = require("../utils/crypto");
const cloudinary = require("../config/cloudinary");

const router = express.Router();

// ============================
// SHARE FILE
// ============================
router.post("/", authMiddleware, async (req, res) => {
    try {
        // Validate payload using Zod
        const result = shareSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: "Invalid input parameters",
                errors: result.error.flatten().fieldErrors
            });
        }

        const {
            fileId,
            sharedWith,
            permission,
            expiry,
            downloadLimit
        } = result.data;

        // Find file
        const file = await File.findById(fileId);
        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        // Check ownership
        if (file.owner.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You can only share your own files"
            });
        }

        // Find user
        const user = await User.findById(sharedWith);
        if (!user) {
            return res.status(404).json({
                message: "User to share with not found"
            });
        }

        // Don't share with yourself
        if (user._id.toString() === req.user.id) {
            return res.status(400).json({
                message: "You cannot share a file with yourself"
            });
        }

        // Create permission
        const newPermission = await Permission.create({
            fileId: fileId,
            sharedWith: sharedWith,
            permission: permission,
            expiry: new Date(expiry),
            downloadLimit: downloadLimit || null,
            downloads: 0
        });

        await logActivity({
            user: req.user.id,
            file: file._id,
            fileName: file.originalName,
            action: "SHARE",
            req,
            status: "SUCCESS"
        });

        res.status(201).json({
            message: "File shared successfully",
            permission: newPermission
        });

    } catch (error) {
        console.error("SHARE FILE ERROR:", error);
        res.status(500).json({
            message: "Could not share file"
        });
    }
});

// ============================
// GET SHARED WITH ME FILES
// ============================
router.get("/", authMiddleware, async (req, res) => {
    try {
        const permissions = await Permission.find({
            sharedWith: req.user.id
        })
        .populate("fileId")
        .populate("sharedWith", "name email")
        .sort({
            createdAt: -1
        });

        res.status(200).json(permissions);

    } catch (error) {
        console.error("GET SHARED FILES ERROR:", error);
        res.status(500).json({
            message: "Could not fetch shared files"
        });
    }
});

// ============================
// GET SHARED BY ME
// ============================
router.get("/shared-by-me", authMiddleware, async (req, res) => {
    try {
        const files = await File.find({ owner: req.user.id });
        const fileIds = files.map(f => f._id);

        const permissions = await Permission.find({ fileId: { $in: fileIds } })
            .populate("fileId")
            .populate("sharedWith", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json(permissions);
    } catch (error) {
        console.error("GET SHARED BY ME ERROR:", error);
        res.status(500).json({
            message: "Could not fetch files shared by you"
        });
    }
});

// ============================
// REVOKE PERMISSION
// ============================
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const permission = await Permission.findById(req.params.id);
        if (!permission) {
            return res.status(404).json({
                message: "Permission not found"
            });
        }

        const file = await File.findById(permission.fileId);
        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        // Only owner can revoke
        if (file.owner.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the file owner can revoke access"
            });
        }

        await Permission.findByIdAndDelete(req.params.id);

        await logActivity({
            user: req.user.id,
            file: file._id,
            fileName: file.originalName,
            action: "PERMISSION_REVOKED",
            req,
            status: "SUCCESS"
        });

        res.status(200).json({
            message: "File sharing permission revoked"
        });

    } catch (error) {
        console.error("DELETE SHARE ERROR:", error);
        res.status(500).json({
            message: "Could not revoke permission"
        });
    }
});

// ============================
// DOWNLOAD SHARED FILE
// ============================
router.get("/:id/download", authMiddleware, async (req, res) => {
    try {
        // 1. Find permission
        const permission = await Permission.findById(req.params.id);
        if (!permission) {
            return res.status(404).json({
                message: "Share permission not found"
            });
        }

        // 2. Check that logged-in user is recipient
        if (permission.sharedWith.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You do not have access to this file"
            });
        }

        // 3. Check permission type
        if (permission.permission !== "DOWNLOAD") {
            return res.status(403).json({
                message: "Download permission is not allowed"
            });
        }

        // 4. Check expiry
        if (permission.expiry && new Date() > new Date(permission.expiry)) {
            return res.status(403).json({
                message: "File sharing permission has expired"
            });
        }

        // 5. Check download limit
        if (
            permission.downloadLimit !== null &&
            permission.downloads >= permission.downloadLimit
        ) {
            return res.status(403).json({
                message: "Download limit exceeded"
            });
        }

        // 6. Find actual file
        const file = await File.findById(permission.fileId);
        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        // 7. Make sure Cloudinary ID exists
        if (!file.cloudinaryPublicId) {
            return res.status(404).json({
                message: "Cloudinary file ID not found"
            });
        }

        // 8. Generate signed URL
        const signedUrl = cloudinary.url(file.cloudinaryPublicId, {
            resource_type: file.resourceType,
            type: "authenticated",
            sign_url: true
        });

        // 9. Increase download count
        permission.downloads += 1;
        await permission.save();

        // Log activity
        await logActivity({
            user: req.user.id,
            file: file._id,
            fileName: file.originalName,
            action: "DOWNLOAD",
            req,
            status: "SUCCESS"
        });

        // Decrypt or stream raw file based on encryption IV presence
        if (!file.iv) {
            const response = await axios.get(signedUrl, {
                responseType: "stream"
            });
            res.setHeader("Content-Disposition", `attachment; filename="${file.originalName}"`);
            res.setHeader("Content-Type", file.mimeType);
            response.data.pipe(res);
        } else {
            const response = await axios.get(signedUrl, {
                responseType: "arraybuffer"
            });
            const decryptedBuffer = decryptBuffer(Buffer.from(response.data), file.iv);
            res.setHeader("Content-Disposition", `attachment; filename="${file.originalName}"`);
            res.setHeader("Content-Type", file.mimeType);
            res.send(decryptedBuffer);
        }

    } catch (error) {
        console.error("SHARED FILE DOWNLOAD ERROR:", error);
        res.status(500).json({
            message: "Shared file download failed"
        });
    }
});

// ============================
// VIEW/PREVIEW SHARED FILE
// ============================
router.get("/:id/view", authMiddleware, async (req, res) => {
    try {
        // 1. Find permission
        const permission = await Permission.findById(req.params.id);
        if (!permission) {
            return res.status(404).json({
                message: "Share permission not found"
            });
        }

        // 2. Check that logged-in user is recipient
        if (permission.sharedWith.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You do not have access to this file"
            });
        }

        // 3. Check expiry
        if (permission.expiry && new Date() > new Date(permission.expiry)) {
            return res.status(403).json({
                message: "File sharing permission has expired"
            });
        }

        // 4. Find actual file
        const file = await File.findById(permission.fileId);
        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        // 5. Make sure Cloudinary ID exists
        if (!file.cloudinaryPublicId) {
            return res.status(404).json({
                message: "Cloudinary file ID not found"
            });
        }

        // 6. Generate signed URL
        const signedUrl = cloudinary.url(file.cloudinaryPublicId, {
            resource_type: file.resourceType,
            type: "authenticated",
            sign_url: true
        });

        // Decrypt or stream raw file based on encryption IV presence
        if (!file.iv) {
            const response = await axios.get(signedUrl, {
                responseType: "stream"
            });
            res.setHeader("Content-Disposition", `inline; filename="${file.originalName}"`);
            res.setHeader("Content-Type", file.mimeType);
            response.data.pipe(res);
        } else {
            const response = await axios.get(signedUrl, {
                responseType: "arraybuffer"
            });
            const decryptedBuffer = decryptBuffer(Buffer.from(response.data), file.iv);
            res.setHeader("Content-Disposition", `inline; filename="${file.originalName}"`);
            res.setHeader("Content-Type", file.mimeType);
            res.send(decryptedBuffer);
        }

    } catch (error) {
        console.error("SHARED FILE VIEW ERROR:", error);
        res.status(500).json({
            message: "Shared file preview failed"
        });
    }
});

module.exports = router;