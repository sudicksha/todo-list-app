const mongoose = require("mongoose");

const DEFAULT_DB_NAME = "personal_todo_db";

/**
 * Connect to MongoDB with Mongoose.
 * MONGODB_URI may be a local URI or an Atlas SRV URI.
 * MONGODB_DB selects the database name (defaults to personal_todo_db).
 */
async function connectDB() {
  const uri = (process.env.MONGODB_URI || "").trim();

  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Create backend/.env with MONGODB_URI before starting the server."
    );
  }

  const dbName = (process.env.MONGODB_DB || DEFAULT_DB_NAME).trim();

  mongoose.set("strictQuery", true);

  mongoose.connection.on("connected", () => {
    console.log(`MongoDB connected (database "${dbName}").`);
  });

  mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", error.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected. The API will reject requests until it reconnects.");
  });

  await mongoose.connect(uri, {
    dbName,
    autoIndex: true,
    serverSelectionTimeoutMS: 10000
  });

  return mongoose.connection;
}

module.exports = connectDB;
