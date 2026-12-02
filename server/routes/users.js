const express = require("express");

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {

    try {

        const users = await User.find(
            {
                _id: {
                    $ne: req.user.id
                }
            },
            {
                name: 1,
                email: 1
            }
        ).lean();

        res.status(200).json(users);

    } catch (error) {

        console.error("GET USERS ERROR:", error);

        res.status(500).json({
            message: "Could not fetch users"
        });

    }

});

module.exports = router;