const ActivityLog = require("../models/ActivityLog");

const getClientIp = (req) => {
    if (!req) return null;

    const cfIp = req.headers["cf-connecting-ip"];
    const forwarded = req.headers["x-forwarded-for"];
    let rawIp = cfIp || (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : null) || req.ip || null;

    if (!rawIp) return null;
    if (rawIp === "::1") return "127.0.0.1";
    if (rawIp.startsWith("::ffff:")) return rawIp.slice(7);
    return rawIp;
};

const logActivity = async ({
    user = null,
    file = null,
    fileName = null,
    action,
    req,
    status = "SUCCESS"
}) => {

    try {

        await ActivityLog.create({

            user: user,

            file: file,

            fileName: fileName,

            action: action,

            ip: getClientIp(req),

            device:
                req ? (req.headers["user-agent"] || "Unknown") : "Unknown",

            status: status

        });

    } catch (error) {

        console.error(
            "ACTIVITY LOG ERROR:",
            error
        );

    }

};

module.exports = logActivity;