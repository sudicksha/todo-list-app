class ApiError extends Error {
  constructor(statusCode, message, expose = true) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode;
    this.expose = expose;
    Error.captureStackTrace?.(this, ApiError);
  }
}

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    return Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function notFound(req, res, next) {
  next(new ApiError(404, "Endpoint not found."));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = error.statusCode || error.status || 500;
  let message =
    error.expose === false ? "Internal server error." : error.message || "Internal server error.";

  if (error.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload.";
  } else if (error.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(error.errors)
      .map((item) => item.message)
      .join(" ");
  } else if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier.";
  } else if (error.code === 11000) {
    statusCode = 409;
    message = "A task with conflicting data already exists.";
  } else if (
    error.name === "MongooseServerSelectionError" ||
    error.name === "MongoNetworkError" ||
    error.code === "ECONNREFUSED"
  ) {
    statusCode = 503;
    message = "Database unavailable. Make sure MongoDB is running, then try again.";
    console.error("Database connection problem:", error.message);
  } else if (!error.statusCode && !error.status) {
    console.error(error);
    message = "Internal server error.";
  }

  res.status(statusCode).json({ success: false, message });
}

module.exports = { ApiError, asyncHandler, notFound, errorHandler };
