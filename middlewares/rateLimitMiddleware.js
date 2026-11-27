const rateLimit = require("express-rate-limit");
const env = require("../config/env");

const rateLimitHandler = (message) => (req, res) => {
    res.status(429).json({
        success: false,
        message,
    });
};

const apiLimiter = rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: env.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === "test",
    handler: rateLimitHandler("Too many requests from this IP. Please try again later."),
});

const authLimiter = rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: env.rateLimit.authMax,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === "test",
    handler: rateLimitHandler(
        "Too many authentication attempts. Please wait before trying again."
    ),
});

module.exports = { apiLimiter, authLimiter };
