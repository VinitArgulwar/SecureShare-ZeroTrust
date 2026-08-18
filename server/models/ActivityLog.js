const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: false,
            default: null
        },

        file: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "File",
            default: null
        },

        fileName: {
            type: String,
            default: null
        },

        action: {
            type: String,
            enum: [
                "LOGIN",
                "FAILED_LOGIN",
                "UPLOAD",
                "DOWNLOAD",
                "SHARE",
                "DELETE",
                "PERMISSION_REVOKED",
                "REGISTER"
            ],
            required: true
        },

        ip: {
            type: String,
            default: null
        },

        device: {
            type: String,
            default: null
        },

        status: {
            type: String,
            enum: [
                "SUCCESS",
                "FAILED"
            ],
            required: true
        }
    },

    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "ActivityLog",
    activityLogSchema
);
