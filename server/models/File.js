const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    filename: {
        type: String,
        required: true
    },

    originalName: {
        type: String,
        required: true
    },

    mimeType: {
        type: String,
        required: true
    },

    size: {
        type: Number,
        required: true
    },

    cloudinaryPublicId: {
        type: String,
        required: true
    },

    cloudinaryUrl: {
        type: String,
        required: true
    },

    resourceType: {
        type: String,
        required:true
    },

    iv: {
        type: String,
        default: null
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("File", fileSchema);