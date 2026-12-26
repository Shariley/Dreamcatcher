import express from "express";
import http from "node:http";
import cors from "cors";
import { connectToDatabase, closeDatabaseConnection } from "./database/db.js";
import users from "./routes/users.js";
import authRoutes from "./routes/auth.js";
import favoritesRoutes from "./routes/favorites.js";
import profileRoutes from "./routes/profile.js";
import queueRoutes from "./routes/queue.js";
import { authToken } from "./middleware/auth.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || "127.0.0.1";

/* Require a configured signing secret */
if (!process.env.SECRET_KEY?.trim()) {
    console.error("SECRET_KEY must be configured.");
    process.exit(1);
}

/* Allow only the configured frontend origins */
const allowedOrigins = (
    process.env.FRONTEND_URLS || "http://localhost:1234,http://127.0.0.1:1234"
).split(",").map(url => url.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
    optionsSuccessStatus: 204
}));

/* Log request outcomes without URLs or personal data */
app.use((req, res, next) => {
    const start = Date.now();

    res.on("finish", () => {
        console.info(`${req.method} ${res.statusCode} ${Date.now() - start}ms`);
    });

    next();
});

app.use(express.json({ limit: "32kb" }));

/* Public API routes */
app.use("/api/v1/users", users);
app.use("/api/v1/auth", authRoutes);
app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

/* Protected API routes */
app.use("/api/v1/profile", authToken, profileRoutes);
app.use("/api/v1/favorites", authToken, favoritesRoutes);
app.use("/api/v1/queue", authToken, queueRoutes);

/* Handle unknown routes */
app.use((_req, res) => {
    res.status(404).json({ error: "Route not found" });
});

/* Return safe error messages */
app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);

    const status = err.status === 400 || err.status === 413 ? err.status : 500;
    if (status === 500) console.error("Unhandled server error");

    const message = status === 400 ? "Invalid request body"
        : status === 413 ? "Request body is too large"
            : "Internal server error";

    res.status(status).json({ error: message });
});

const server = http.createServer(app);

/* Start only after the database is ready */
try {
    app.locals.db = await connectToDatabase();

    server.listen(PORT, HOST, () => {
        console.info(`Server running on port ${PORT}`);
    });
} catch {
    console.error("Startup failed. Check the database connection and configuration.");
    process.exit(1);
}

/* Close the database on shutdown */
function shutdown() {
    server.close(async () => {
        try {
            await closeDatabaseConnection();
            process.exit(0);
        } catch {
            process.exit(1);
        }
    });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
