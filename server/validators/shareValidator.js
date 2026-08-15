const { z } = require("zod");

const shareSchema = z.object({
    fileId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid File ID format"),
    sharedWith: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid User ID format"),
    permission: z.enum(["VIEW", "DOWNLOAD"]),
    expiry: z.string().datetime("Expiry must be a valid ISO date string").refine(val => {
        return new Date(val) > new Date();
    }, {
        message: "Expiry date must be in the future"
    }),
    downloadLimit: z.number().int().min(1, "Download limit must be at least 1").nullable().optional()
});

module.exports = {
    shareSchema
};
