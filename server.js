const env = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const app = require("./app");

let server;

const startServer = async () => {
    await connectDB();

    server = app.listen(env.port, () => {
        console.log(`Server is running on http://localhost:${env.port}`);
        console.log(`Swagger Docs available at http://localhost:${env.port}/api-docs`);
    });
};

const shutdown = async (signal) => {
    console.log(`${signal} received. Closing server gracefully...`);
    if (server) {
        server.close(async () => {
            await disconnectDB();
            process.exit(0);
        });
    } else {
        await disconnectDB();
        process.exit(0);
    }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
