const mongoose = require("mongoose");

const { Schema } = mongoose;

const EXPIRATION_WINDOW_MS = 24 * 60 * 60 * 1000;
const PRIORITIES = ["High", "Medium", "Low"];
const STATUSES = ["Pending", "Completed"];

const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required."],
      trim: true,
      maxlength: [100, "Task title cannot exceed 100 characters."]
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters."]
    },
    category: {
      type: String,
      default: "Uncategorized",
      trim: true,
      maxlength: [50, "Category cannot exceed 50 characters."]
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: "Priority must be High, Medium or Low."
      },
      default: "Medium"
    },
    dueDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: "Status must be Pending or Completed."
      },
      default: "Pending"
    },
    createdAt: {
      type: Date,
      default: Date.now,
      required: true,
      immutable: true
    },
    updatedAt: {
      type: Date,
      default: Date.now,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true,
      immutable: true
    }
  },
  {
    collection: "tasks",
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform(document, returned) {
        returned.id = returned._id.toString();
        delete returned._id;
        return returned;
      }
    }
  }
);

/**
 * MongoDB TTL index. When expiresAt is reached, MongoDB removes the document.
 * The TTL monitor runs in the background, so a document may be removed slightly
 * after the exact 24-hour mark.
 */
taskSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Speeds up the default "newest first" listing.
taskSchema.index({ createdAt: -1 });

/**
 * A new task always expires exactly 24 hours after creation.
 * Editing or completing a task never touches expiresAt, so the TTL is preserved.
 */
taskSchema.pre("validate", function setExpiration() {
  if (!this.isNew) return;

  if (!this.createdAt) this.createdAt = new Date();
  this.expiresAt = new Date(this.createdAt.getTime() + EXPIRATION_WINDOW_MS);
});

taskSchema.pre("save", function touchUpdatedAt() {
  this.updatedAt = new Date();
});

taskSchema.virtual("completed").get(function isCompleted() {
  return this.status === "Completed";
});

const Task = mongoose.model("Task", taskSchema);

// Shared with the controller so creation uses one source of truth.
Task.EXPIRATION_WINDOW_MS = EXPIRATION_WINDOW_MS;

module.exports = Task;
