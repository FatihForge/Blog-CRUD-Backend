const dotenv = require("dotenv");

dotenv.config({ quiet: true });

const requiredVars = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];

const missingVars = requiredVars.filter((key) => !process.env[key]);
if (missingVars.length > 0) {
    console.error(
        `Missing required environment variables: ${missingVars.join(", ")}`
    );
    process.exit(1);
}

const parseOrigins = (value) => {
    if (!value) return ["http://localhost:5000"];
    return value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
};

const env = {
    nodeEnv: process.env.NODE_ENV || "development",
    port: parseInt(process.env.PORT, 10) || 5000,
    mongoUri: process.env.MONGO_URI,
    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET,
        refreshSecret: process.env.JWT_REFRESH_SECRET,
        accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
        refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    },
    corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,
    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
        max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 200,
        authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 20,
    },
};

module.exports = env;
