const express = require("express");

const ActivityLog =
    require("../models/ActivityLog");

const authMiddleware =
    require("../middleware/authMiddleware");

const router = express.Router();


// ============================
// GET RECENT ACTIVITY
// ============================

router.get(
    "/",
    authMiddleware,
    async (req, res) => {

        try {

            const activities =
                await ActivityLog.find({
                    user: req.user.id
                })
                .populate(
                    "file",
                    "originalName"
                )
                .sort({
                    createdAt: -1
                })
                .limit(10)
                .lean();


            res.status(200).json(
                activities
            );

        } catch (error) {

            console.error(
                "GET ACTIVITY ERROR:",
                error
            );

            res.status(500).json({
                message:
                    "Could not fetch activity"
            });

        }

    }
);


module.exports = router;