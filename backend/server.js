require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDB = require("./config/db");
const Task = require("./models/Task");
const taskRoutes = require("./routes/taskRoutes");
const authenticate = require("./middleware/auth");
const { ApiError, notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

const configuredOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Any localhost/127.0.0.1 port is allowed so the frontend works whether it is
// served by Express (port 5000) or by a tool such as VS Code Live Server (5500).
const LOCAL_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function isOriginAllowed(origin) {
  if (!origin) return true;
  // Browsers send "null" for pages opened directly from disk (file://).
  if (origin === "null" && process.env.NODE_ENV !== "production") return true;
  if (configuredOrigins.includes(origin)) return true;
  return LOCAL_ORIGIN_PATTERN.test(origin);
}

app.disable("x-powered-by");

app.use(
  helmet({
    // The API may be consumed by the frontend from another local origin.
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        // This app runs on plain HTTP locally. Upgrading requests to HTTPS would
        // break the API calls, so leave this directive disabled.
        "upgrade-insecure-requests": null
      }
    }
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) return callback(null, true);
      return callback(new ApiError(403, `Origin "${origin}" is not allowed by CORS.`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-api-key"],
    optionsSuccessStatus: 204
  })
);

app.use(express.json({ limit: "25kb" }));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    database: require("mongoose").connection.readyState === 1 ? "connected" : "disconnected",
    uptime: Math.round(process.uptime())
  });
});

app.use("/api/tasks", authenticate, taskRoutes);

// Unknown /api routes must return JSON, never the frontend HTML.
app.use("/api", notFound);

// Serve the vanilla HTML/CSS/JS frontend from the same origin.
app.use(express.static(FRONTEND_DIR, { extensions: ["html"] }));

app.get("/", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();

    // Ensure the TTL index exists before accepting requests.
    await Task.init();

    const server = app.listen(PORT, () => {
      console.log(`API ready at http://localhost:${PORT}/api`);
      console.log(`Frontend ready at http://localhost:${PORT}`);
    });

    server.on("error", (error) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use. Stop the other process or set a different PORT in backend/.env.`
        );
      } else {
        console.error("HTTP server error:", error.message);
      }
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

if (require.main === module) startServer();

module.exports = app;
