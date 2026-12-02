const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const helmet = require("helmet");
require("dotenv").config();

// Route files
const authRoutes = require("./routes/authRoutes");
const loginRoutes = require("./routes/login");
const profileRoutes = require("./routes/profile");
const fileRoutes = require("./routes/files");
const shareRoutes = require("./routes/share");
const userRoutes = require("./routes/users");
const activityRoutes = require("./routes/activity");
const adminRoutes = require("./routes/admin"); // New admin panel routes

const app = express();
app.set("trust proxy", 1);

// ============================
// SECURITY MIDDLEWARE
// ============================
app.use(helmet()); // Secure HTTP headers
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5175",
    "https://secureshare1-dzm0.onrender.com"
];

if (process.env.FRONTEND_URL) {
    const urls = process.env.FRONTEND_URL.split(",").map(url => url.trim());
    allowedOrigins.push(...urls);
}

app.use(
    cors({
        origin: function (origin, callback) {
            // Allow requests with no origin (like mobile apps or curl requests)
            if (!origin) return callback(null, true);
            if (
                allowedOrigins.indexOf(origin) !== -1 ||
                /^http:\/\/localhost:\d+$/.test(origin) ||
                /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)
            ) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"), false);
        },
        credentials: true
    })
);

app.use(express.json());

// Serve static files (if any fallback)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ============================
// API ROUTING
// ============================
app.use("/api/auth", authRoutes);     // Contains registration, verification, reset routes
app.use("/api/auth", loginRoutes);      // Contains login route
app.use("/api/profile", profileRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/share", shareRoutes);
app.use("/api/users", userRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/admin", adminRoutes);     // Admin operations

app.get("/", (req, res) => {
    res.json({
        message: "SecureShare server is running"
    });
});

// ============================
// DATABASE CONNECTION & SERVER START
// ============================
const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

mongoose
    .connect(process.env.MONGO_URL)
    .then(() => {
        console.log("MongoDB connected successfully!");
    })
    .catch((error) => {
        console.error("MongoDB connection failed! Please check your database connection or network settings:");
        console.error(error);
    });