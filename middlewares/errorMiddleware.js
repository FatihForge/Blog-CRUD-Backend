const ApiError = require("../utils/ApiError");
const env = require("../config/env");

const notFoundHandler = (req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";
    let errors = err.errors || [];

    if (err.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400)) {
        statusCode = 400;
        message = "Malformed JSON payload.";
    } else if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = "Validation failed";
        errors = Object.values(err.errors).map((e) => ({
            field: e.path,
            message: e.message,
        }));
    } else if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
        message = `Duplicate value for ${field}. Please use a different value.`;
    } else if (err.name === "JsonWebTokenError") {
        statusCode = 401;
        message = "Invalid authentication token.";
    } else if (err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Authentication token expired.";
    }

    const payload = {
        success: false,
        message,
    };

    if (errors.length > 0) {
        payload.errors = errors;
    }

    if (env.nodeEnv === "development" && statusCode >= 500) {
        payload.stack = err.stack;
    }

    res.status(statusCode).json(payload);
};

module.exports = { notFoundHandler, errorHandler };
