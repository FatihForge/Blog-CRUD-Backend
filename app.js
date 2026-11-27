const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");

const env = require("./config/env");
const swaggerSpec = require("./config/swagger");
const apiRoutes = require("./routes");
const sanitizeInput = require("./middlewares/sanitizeMiddleware");
const { apiLimiter } = require("./middlewares/rateLimitMiddleware");
const { notFoundHandler, errorHandler } = require("./middlewares/errorMiddleware");

const app = express();

app.disable("x-powered-by");

// Relax CSP only on Swagger UI routes so its inline assets work cleanly
app.use(
    "/api-docs",
    helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
    })
);

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
            },
        },
    })
);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || env.corsOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

app.use(compression());
app.use(express.json({ limit: "50kb" }));
app.use(express.urlencoded({ extended: true, limit: "50kb" }));
app.use(cookieParser());
app.use(sanitizeInput);

if (env.nodeEnv !== "test") {
    app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));
}

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Blog Backend API is running!",
        documentation: "/api-docs",
        openApiJson: "/api-docs.json",
        health: "/api/v1/health",
        apiBase: "/api/v1",
    });
});

app.get("/api-docs.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerSpec);
});

app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
        explorer: true,
        customSiteTitle: "Blog Platform API Docs",
        swaggerOptions: {
            persistAuthorization: true,
        },
    })
);

app.use("/api/v1", apiLimiter, apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
