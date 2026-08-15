const mongoose = require("mongoose");

const permissionSchema = new mongoose.Schema({

    fileId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "File",
        required: true
    },

    sharedWith: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    permission: {
        type: String,
        enum: ["VIEW", "DOWNLOAD"],
        required: true
    },

    expiry: {
        type: Date,
        required: true
    },

    downloadLimit: {
        type: Number,
        default: null
    },

    downloads: {
        type: Number,
        default: 0
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});

module.exports = mongoose.model(
    "Permission",
    permissionSchema
);