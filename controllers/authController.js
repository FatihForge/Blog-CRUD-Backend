const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const env = require("../config/env");
const { sendResponse } = require("../utils/ApiResponse");
const {
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
    hashToken,
} = require("../utils/jwt");

const MAX_SESSIONS = 5;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const sanitizeUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    bio: user.bio,
    avatar: user.avatar,
    isActive: user.isActive,
    writerRequest: user.writerRequest,
    createdAt: user.createdAt,
});

const getCookieOptions = () => ({
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
});

const pruneAndStoreRefreshToken = (user, refreshToken, req) => {
    const now = new Date();
    const activeTokens = (user.refreshTokens || []).filter(
        (entry) => entry.expiresAt > now
    );

    activeTokens.push({
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_COOKIE_MAX_AGE_MS),
        userAgent: String(req.headers["user-agent"] || "").slice(0, 200),
        ip: req.ip || "",
    });

    user.refreshTokens = activeTokens.slice(-MAX_SESSIONS);
};

const issueSession = async (user, req, res) => {
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    pruneAndStoreRefreshToken(user, refreshToken, req);
    await user.save();

    res.cookie("refreshToken", refreshToken, getCookieOptions());

    return { accessToken, refreshToken };
};

const register = asyncHandler(async (req, res) => {
    const { name, email, password, bio } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new ApiError(409, "An account with this email already exists.");
    }

    const user = new User({
        name,
        email,
        password,
        bio: bio || "",
        role: "user",
    });

    const tokens = await issueSession(user, req, res);

    sendResponse(res, 201, "Registration successful", {
        user: sanitizeUser(user),
        ...tokens,
    });
});

const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select(
        "+password +refreshTokens +failedLoginAttempts +lockUntil"
    );

    if (!user) {
        throw new ApiError(401, "Invalid email or password.");
    }

    if (!user.isActive) {
        throw new ApiError(403, "Your account has been deactivated.");
    }

    if (user.isLocked()) {
        throw new ApiError(
            423,
            "Account temporarily locked due to multiple failed login attempts. Try again later."
        );
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
            user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        }
        await user.save();
        throw new ApiError(401, "Invalid email or password.");
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    const tokens = await issueSession(user, req, res);

    sendResponse(res, 200, "Login successful", {
        user: sanitizeUser(user),
        ...tokens,
    });
});

const refreshToken = asyncHandler(async (req, res) => {
    const incomingToken = req.body?.refreshToken || req.cookies?.refreshToken;
    if (!incomingToken) {
        throw new ApiError(401, "Refresh token is required.");
    }

    let decoded;
    try {
        decoded = verifyRefreshToken(incomingToken);
    } catch {
        throw new ApiError(401, "Invalid or expired refresh token.");
    }

    if (decoded.type !== "refresh" || !decoded.sub) {
        throw new ApiError(401, "Invalid token type.");
    }

    const user = await User.findById(decoded.sub).select("+refreshTokens");
    if (!user || !user.isActive) {
        throw new ApiError(401, "User not found or account deactivated.");
    }

    if ((user.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
        throw new ApiError(401, "Session revoked. Please log in again.");
    }

    const incomingHash = hashToken(incomingToken);
    const now = new Date();
    const tokenIndex = (user.refreshTokens || []).findIndex(
        (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
    );

    if (tokenIndex === -1) {
        // Reuse detection: revoke all sessions if a previously rotated token is presented
        user.refreshTokens = [];
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();
        res.clearCookie("refreshToken", { path: "/api/v1/auth" });
        throw new ApiError(401, "Refresh token reuse detected. All sessions revoked.");
    }

    user.refreshTokens.splice(tokenIndex, 1);
    const tokens = await issueSession(user, req, res);

    sendResponse(res, 200, "Token refreshed successfully", tokens);
});

const logout = asyncHandler(async (req, res) => {
    const incomingToken = req.body?.refreshToken || req.cookies?.refreshToken;

    if (incomingToken) {
        try {
            const decoded = verifyRefreshToken(incomingToken);
            const user = await User.findById(decoded.sub).select("+refreshTokens");
            if (user) {
                const targetHash = hashToken(incomingToken);
                user.refreshTokens = (user.refreshTokens || []).filter(
                    (entry) => entry.tokenHash !== targetHash
                );
                await user.save();
            }
        } catch {
            // Token may already be expired/invalid; still clear cookie cleanly
        }
    }

    res.clearCookie("refreshToken", { path: "/api/v1/auth" });
    sendResponse(res, 200, "Logged out successfully");
});

const logoutAll = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+refreshTokens");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    user.refreshTokens = [];
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    res.clearCookie("refreshToken", { path: "/api/v1/auth" });
    sendResponse(res, 200, "Logged out from all devices successfully");
});

const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (currentPassword === newPassword) {
        throw new ApiError(400, "New password must differ from current password.");
    }

    const user = await User.findById(req.user._id).select("+password +refreshTokens");
    if (!user) {
        throw new ApiError(404, "User not found.");
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
        throw new ApiError(401, "Current password is incorrect.");
    }

    user.password = newPassword;
    user.refreshTokens = [];
    user.tokenVersion = (user.tokenVersion || 0) + 1;

    const tokens = await issueSession(user, req, res);

    sendResponse(res, 200, "Password changed successfully", tokens);
});

module.exports = {
    register,
    login,
    refreshToken,
    logout,
    logoutAll,
    changePassword,
};
