const jwt = require("jsonwebtoken");

const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: "Authorization token required"
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Invalid authorization format"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );
        
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(401).json({
                message: "User no longer exists"
            });
        }

        if (user.blocked) {
            return res.status(403).json({
                message: "Your account is blocked. Please contact support."
            });
        }

        req.user = {
            id: user._id.toString(),
            role: user.role,
            email: user.email,
            verified: user.verified
        };

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = authMiddleware;