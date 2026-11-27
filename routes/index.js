const express = require("express");
const mongoose = require("mongoose");
const { sendResponse } = require("../utils/ApiResponse");

const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");
const categoryRoutes = require("./categoryRoutes");
const blogRoutes = require("./blogRoutes");
const commentRoutes = require("./commentRoutes");
const adminRoutes = require("./adminRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
    const dbStates = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    };

    sendResponse(res, 200, "API is healthy", {
        status: "ok",
        database: dbStates[mongoose.connection.readyState] || "unknown",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/categories", categoryRoutes);
router.use("/blogs", blogRoutes);
router.use("/comments", commentRoutes);
router.use("/admin", adminRoutes);

module.exports = router;
