const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyAccessToken } = require("../utils/jwt");

const extractToken = (req) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }
    if (req.cookies && req.cookies.accessToken) {
        return req.cookies.accessToken;
    }
    return null;
};

const resolveUserFromToken = async (token) => {
    let decoded;
    try {
        decoded = verifyAccessToken(token);
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            throw new ApiError(401, "Access token expired. Please refresh or log in again.");
        }
        throw new ApiError(401, "Invalid access token.");
    }

    if (decoded.type !== "access" || !decoded.sub) {
        throw new ApiError(401, "Invalid token type.");
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
        throw new ApiError(401, "User associated with this token no longer exists.");
    }

    if (!user.isActive) {
        throw new ApiError(403, "Your account has been deactivated. Contact an administrator.");
    }

    if ((user.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
        throw new ApiError(401, "Session has been revoked. Please log in again.");
    }

    if (user.changedPasswordAfter(decoded.iat)) {
        throw new ApiError(401, "Password was recently changed. Please log in again.");
    }

    return user;
};

const authenticate = asyncHandler(async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        throw new ApiError(401, "Authentication required. Provide a Bearer token.");
    }

    req.user = await resolveUserFromToken(token);
    next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        req.user = null;
        return next();
    }

    try {
        req.user = await resolveUserFromToken(token);
    } catch {
        req.user = null;
    }
    next();
});

module.exports = { authenticate, optionalAuth };
