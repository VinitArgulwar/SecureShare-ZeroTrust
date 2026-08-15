const ActivityLog = require("../models/ActivityLog");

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

            ip: req ? req.ip : null,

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