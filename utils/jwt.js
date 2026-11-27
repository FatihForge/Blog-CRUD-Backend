const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

const signAccessToken = (user) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role,
            tokenVersion: user.tokenVersion || 0,
            type: "access",
        },
        env.jwt.accessSecret,
        {
            expiresIn: env.jwt.accessExpiresIn,
            issuer: "blog-crud-backend",
            audience: "blog-api-users",
        }
    );
};

const signRefreshToken = (user) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            tokenVersion: user.tokenVersion || 0,
            jti: crypto.randomUUID(),
            type: "refresh",
        },
        env.jwt.refreshSecret,
        {
            expiresIn: env.jwt.refreshExpiresIn,
            issuer: "blog-crud-backend",
            audience: "blog-api-users",
        }
    );
};

const verifyAccessToken = (token) => {
    return jwt.verify(token, env.jwt.accessSecret, {
        issuer: "blog-crud-backend",
        audience: "blog-api-users",
    });
};

const verifyRefreshToken = (token) => {
    return jwt.verify(token, env.jwt.refreshSecret, {
        issuer: "blog-crud-backend",
        audience: "blog-api-users",
    });
};

const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};

module.exports = {
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
    hashToken,
};
