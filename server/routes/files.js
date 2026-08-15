const express = require("express");
const multer = require("multer");
const axios = require("axios");

const File = require("../models/File");
const Permission = require("../models/Permission");
const authMiddleware = require("../middleware/authMiddleware");
const cloudinary = require("../config/cloudinary");
const router = express.Router();
const logActivity = require("../utils/activityLogger");
const { encryptBuffer, decryptBuffer } = require("../utils/crypto");

// ============================
// MULTER STORAGE
// ============================
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage
});

// File validation constraints
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml",
    "video/mp4", "video/mpeg", "video/quicktime", "video/x-msvideo",
    "text/plain", "text/html", "text/css", "text/csv", "text/markdown",
    "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip", "application/x-zip-compressed", "application/x-tar", "application/x-gzip"
];

// ============================
// DOWNLOAD FILE (OWNER)
// ============================
router.get(
    "/:id/download",
    authMiddleware,
    async (req, res) => {
        try {
            // Find file in MongoDB
            const file = await File.findById(req.params.id);

            if (!file) {
                return res.status(404).json({
                    message: "File not found"
                });
            }

            // Check ownership
            if (file.owner.toString() !== req.user.id) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }

            // Make sure Cloudinary public ID exists
            if (!file.cloudinaryPublicId) {
                return res.status(404).json({
                    message: "Cloudinary file ID not found"
                });
            }

            // Generate timed, signed Cloudinary URL
            const signedUrl = cloudinary.url(file.cloudinaryPublicId, {
                resource_type: file.resourceType,
                type: "authenticated",
                sign_url: true
            });

            // Log activity
            await logActivity({
                user: req.user.id,
                file: file._id,
                fileName: file.originalName,
                action: "DOWNLOAD",
                req,
                status: "SUCCESS"
            });

            // Stream or download buffer based on whether file is encrypted
            if (!file.iv) {
                // Legacy unencrypted files -> stream directly
                const response = await axios.get(signedUrl, {
                    responseType: "stream"
                });

                res.setHeader(
                    "Content-Disposition",
                    `attachment; filename="${file.originalName}"`
                );
                res.setHeader("Content-Type", file.mimeType);
                response.data.pipe(res);
            } else {
                // AES Encrypted files -> download as arraybuffer, decrypt and send
                const response = await axios.get(signedUrl, {
                    responseType: "arraybuffer"
                });

                const decryptedBuffer = decryptBuffer(Buffer.from(response.data), file.iv);

                res.setHeader(
                    "Content-Disposition",
                    `attachment; filename="${file.originalName}"`
                );
                res.setHeader("Content-Type", file.mimeType);
                res.send(decryptedBuffer);
            }

        } catch (error) {
            console.error("DOWNLOAD ERROR:", error);
            res.status(500).json({
                message: "File download failed: " + error.message
            });
        }
    }
);

// ============================
// GET USER FILES (WITH PAGINATION, SEARCH, FILTER)
// ============================
router.get("/", authMiddleware, async (req, res) => {
    try {
        const { search, filter, page, limit, all } = req.query;

        // Backward compatibility: if "all" parameter is true or no query params are provided, return full list
        if (all === "true" || (!search && !filter && !page && !limit)) {
            const files = await File.find({ owner: req.user.id }).sort({ createdAt: -1 });
            const fileIds = files.map(file => file._id);
            const permissions = await Permission.find({
                fileId: { $in: fileIds }
            });

            const filesWithSharing = files.map(file => {
                const filePermissions = permissions.filter(
                    p => p.fileId.toString() === file._id.toString()
                );
                return {
                    ...file.toObject(),
                    isShared: filePermissions.length > 0,
                    shareCount: filePermissions.length
                };
            });
            return res.status(200).json(filesWithSharing);
        }

        // Build MongoDB query
        let query = { owner: req.user.id };

        if (search) {
            query.originalName = { $regex: search, $options: "i" };
        }

        if (filter) {
            const f = filter.toUpperCase();
            if (f === "PDF") {
                query.mimeType = "application/pdf";
            } else if (f === "IMAGES" || f === "IMAGE") {
                query.mimeType = { $regex: /^image\//i };
            } else if (f === "VIDEOS" || f === "VIDEO") {
                query.mimeType = { $regex: /^video\//i };
            } else if (f === "DOCUMENTS" || f === "DOCUMENT") {
                query.mimeType = { 
                    $regex: /(text\/|application\/pdf|application\/msword|vnd\.openxmlformats|vnd\.ms-|zip|octet-stream)/i 
                };
            }
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        const totalFiles = await File.countDocuments(query);
        const files = await File.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum);

        const fileIds = files.map(file => file._id);
        const permissions = await Permission.find({
            fileId: { $in: fileIds }
        });

        const filesWithSharing = files.map(file => {
            const filePermissions = permissions.filter(
                p => p.fileId.toString() === file._id.toString()
            );
            return {
                ...file.toObject(),
                isShared: filePermissions.length > 0,
                shareCount: filePermissions.length
            };
        });

        res.status(200).json({
            files: filesWithSharing,
            pagination: {
                totalFiles,
                totalPages: Math.ceil(totalFiles / limitNum),
                currentPage: pageNum,
                limit: limitNum
            }
        });

    } catch (error) {
        console.error("GET FILES ERROR:", error);
        res.status(500).json({
            message: "Could not fetch files"
        });
    }
});

// ============================
// UPLOAD FILE (WITH AES-256 + CLOUDINARY AUTHENTICATED)
// ============================
router.post(
    "/upload",
    authMiddleware,
    upload.single("file"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "No file received"
                });
            }

            // 1. Zod equivalent file validations
            if (req.file.size > MAX_FILE_SIZE) {
                return res.status(400).json({
                    message: "File size exceeds the maximum limit of 10MB"
                });
            }

            const isValidMime = ALLOWED_MIME_TYPES.includes(req.file.mimetype) ||
                                req.file.mimetype.startsWith("image/") ||
                                req.file.mimetype.startsWith("video/") ||
                                req.file.mimetype.startsWith("text/");
            if (!isValidMime) {
                return res.status(400).json({
                    message: "File type not supported for secure upload"
                });
            }

            // 2. Encrypt file buffer using AES-256-CBC
            const { encryptedBuffer, iv } = encryptBuffer(req.file.buffer);

            // 3. Upload encrypted buffer as raw & authenticated resource to Cloudinary
            const result = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    {
                        resource_type: "raw", // Raw type protects binary data integrity
                        folder: "secureshare",
                        type: "authenticated" // Authenticated delivery type restricts public access
                    },
                    (error, result) => {
                        if (error) {
                            reject(error);
                        } else {
                            resolve(result);
                        }
                    }
                );
                uploadStream.end(encryptedBuffer);
            });

            // 4. Create database file metadata entry
            const newFile = await File.create({
                owner: req.user.id,
                filename: result.public_id,
                originalName: req.file.originalname,
                mimeType: req.file.mimetype,
                size: req.file.size,
                cloudinaryPublicId: result.public_id,
                cloudinaryUrl: result.secure_url,
                resourceType: result.resource_type,
                iv: iv // Save IV for decryption
            });

            await logActivity({
                user: req.user.id,
                file: newFile._id,
                fileName: newFile.originalName,
                action: "UPLOAD",
                req,
                status: "SUCCESS"
            });

            res.status(201).json({
                message: "File uploaded and encrypted successfully",
                file: newFile
            });

        } catch (error) {
            console.error("FILE UPLOAD ERROR:", error);
            res.status(500).json({
                message: "File upload failed"
            });
        }
    }
);

// ============================
// DELETE FILE
// ============================
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const fileId = req.params.id;
        const file = await File.findById(fileId);

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        // Check ownership
        if (file.owner.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not allowed to delete this file"
            });
        }

        // Delete from Cloudinary
        const cloudinaryResult = await cloudinary.uploader.destroy(
            file.cloudinaryPublicId,
            {
                resource_type: file.resourceType
            }
        );

        // Delete from MongoDB
        await File.findByIdAndDelete(fileId);

        // Revoke associated permissions
        await Permission.deleteMany({ fileId: fileId });

        await logActivity({
            user: req.user.id,
            file: fileId,
            fileName: file.originalName,
            action: "DELETE",
            req,
            status: "SUCCESS"
        });

        res.status(200).json({
            message: "File deleted successfully",
            fileId: fileId
        });

    } catch (error) {
        console.error("DELETE FILE ERROR:", error);
        res.status(500).json({
            message: "File deletion failed"
        });
    }
});

module.exports = router;