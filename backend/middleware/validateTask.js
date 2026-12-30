const { ApiError } = require("./errorHandler");

const ALLOWED_PRIORITIES = ["High", "Medium", "Low"];
const ALLOWED_STATUSES = ["Pending", "Completed"];
const IMMUTABLE_FIELDS = ["createdAt", "expiresAt", "_id", "__v"];
const UPDATABLE_FIELDS = ["title", "description", "category", "priority", "dueDate", "completed"];

function hasOwn(object, field) {
  return Object.prototype.hasOwnProperty.call(object, field);
}

function isJsonObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function rejectImmutableFields(body, errors) {
  IMMUTABLE_FIELDS.forEach((field) => {
    if (hasOwn(body, field)) errors.push(`${field} cannot be changed through the API.`);
  });
}

function normalizeString(value, label, errors, options = {}) {
  const { required = false, maxLength = 100 } = options;

  if (value === undefined) {
    if (required) errors.push(`${label} is required.`);
    return undefined;
  }

  if (typeof value !== "string") {
    errors.push(`${label} must be a string.`);
    return undefined;
  }

  const trimmed = value.trim();

  if (required && !trimmed) errors.push(`${label} cannot be empty.`);
  if (trimmed.length > maxLength) errors.push(`${label} cannot exceed ${maxLength} characters.`);

  return trimmed;
}

function normalizePriority(value, errors) {
  if (value === undefined) return "Medium";

  if (typeof value !== "string") {
    errors.push("Priority must be High, Medium or Low.");
    return undefined;
  }

  const normalized = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

  if (!ALLOWED_PRIORITIES.includes(normalized)) {
    errors.push("Priority must be High, Medium or Low.");
    return undefined;
  }

  return normalized;
}

function normalizeDueDate(value, errors) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    errors.push("Due date must be a valid date.");
    return undefined;
  }

  return date;
}

function normalizeStatus(value) {
  if (typeof value !== "string") return null;

  const normalized = value.trim().toLowerCase();
  return ALLOWED_STATUSES.find((status) => status.toLowerCase() === normalized) || null;
}

function validateCreateTask(req, res, next) {
  if (!isJsonObject(req.body)) {
    return next(new ApiError(400, "Request body must be a JSON object."));
  }

  const body = req.body;
  const errors = [];

  rejectImmutableFields(body, errors);

  if (hasOwn(body, "status")) {
    errors.push("New tasks always start as Pending.");
  }

  const validatedTask = {
    title: normalizeString(body.title, "Task title", errors, { required: true, maxLength: 100 }),
    description: normalizeString(body.description, "Description", errors, { maxLength: 500 }) ?? "",
    category: normalizeString(body.category, "Category", errors, { maxLength: 50 }) || "Uncategorized",
    priority: normalizePriority(body.priority, errors),
    dueDate: normalizeDueDate(body.dueDate, errors)
  };

  if (errors.length > 0) return next(new ApiError(400, errors.join(" ")));

  req.validatedTask = validatedTask;
  next();
}

function validateUpdateTask(req, res, next) {
  if (!isJsonObject(req.body)) {
    return next(new ApiError(400, "Request body must be a JSON object."));
  }

  const body = req.body;
  const errors = [];

  rejectImmutableFields(body, errors);

  if (hasOwn(body, "status")) {
    errors.push("Use PATCH /api/tasks/:id/complete to change task status.");
  }

  if (!UPDATABLE_FIELDS.some((field) => hasOwn(body, field))) {
    errors.push("Provide at least one task field to update.");
  }

  if (hasOwn(body, "completed") && typeof body.completed !== "boolean") {
    errors.push("completed must be a boolean.");
  }

  const validatedUpdate = {};

  if (hasOwn(body, "title")) {
    validatedUpdate.title = normalizeString(body.title, "Task title", errors, {
      required: true,
      maxLength: 100
    });
  }
  if (hasOwn(body, "description")) {
    validatedUpdate.description = normalizeString(body.description, "Description", errors, {
      maxLength: 500
    });
  }
  if (hasOwn(body, "category")) {
    validatedUpdate.category =
      normalizeString(body.category, "Category", errors, { maxLength: 50 }) || "Uncategorized";
  }
  if (hasOwn(body, "priority")) {
    validatedUpdate.priority = normalizePriority(body.priority, errors);
  }
  if (hasOwn(body, "dueDate")) {
    validatedUpdate.dueDate = normalizeDueDate(body.dueDate, errors);
  }

  if (Object.keys(validatedUpdate).length === 0 && errors.length === 0) {
    errors.push("Provide at least one task field to update.");
  }

  if (errors.length > 0) return next(new ApiError(400, errors.join(" ")));

  req.validatedUpdate = validatedUpdate;
  next();
}

function validateStatusUpdate(req, res, next) {
  if (!isJsonObject(req.body)) {
    return next(new ApiError(400, "Request body must be a JSON object."));
  }

  const body = req.body;
  const errors = [];
  let nextStatus = null;

  rejectImmutableFields(body, errors);

  if (hasOwn(body, "status")) {
    nextStatus = normalizeStatus(body.status);
    if (!nextStatus) errors.push("Status must be Pending or Completed.");
  }

  if (hasOwn(body, "completed")) {
    if (typeof body.completed !== "boolean") {
      errors.push("completed must be a boolean.");
    } else {
      nextStatus = body.completed ? "Completed" : "Pending";
    }
  }

  if (errors.length > 0) return next(new ApiError(400, errors.join(" ")));

  req.nextStatus = nextStatus;
  next();
}

module.exports = {
  validateCreateTask,
  validateUpdateTask,
  validateStatusUpdate
};
