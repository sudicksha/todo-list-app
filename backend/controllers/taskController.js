const Task = require("../models/Task");
const { ApiError, asyncHandler } = require("../middleware/errorHandler");

const UPDATABLE_FIELDS = ["title", "description", "category", "priority", "dueDate"];

function activeTaskFilter() {
  return { expiresAt: { $gt: new Date() } };
}

async function findActiveTaskById(id) {
  const task = await Task.findOne({ _id: id, ...activeTaskFilter() });

  if (!task) throw new ApiError(404, "Task not found.");

  return task;
}

const getTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find(activeTaskFilter()).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: tasks.length,
    tasks: tasks.map((task) => task.toJSON())
  });
});

const createTask = asyncHandler(async (req, res) => {
  const createdAt = new Date();

  const task = new Task({
    title: req.validatedTask.title,
    description: req.validatedTask.description,
    category: req.validatedTask.category,
    priority: req.validatedTask.priority,
    dueDate: req.validatedTask.dueDate,
    status: "Pending",
    createdAt,
    updatedAt: createdAt,
    expiresAt: new Date(createdAt.getTime() + Task.EXPIRATION_WINDOW_MS)
  });

  await task.save();

  res.status(201).json({
    success: true,
    message: "Task created successfully.",
    task: task.toJSON()
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await findActiveTaskById(req.params.id);

  res.status(200).json({
    success: true,
    task: task.toJSON()
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await findActiveTaskById(req.params.id);

  UPDATABLE_FIELDS.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(req.validatedUpdate, field)) {
      task[field] = req.validatedUpdate[field];
    }
  });

  // createdAt and expiresAt are never assigned here, so editing cannot extend the TTL.
  await task.save();

  res.status(200).json({
    success: true,
    message: "Task updated successfully.",
    task: task.toJSON()
  });
});

const completeTask = asyncHandler(async (req, res) => {
  const task = await findActiveTaskById(req.params.id);
  const nextStatus =
    req.nextStatus || (task.status === "Pending" ? "Completed" : "Pending");
  const statusChanged = nextStatus !== task.status;

  if (statusChanged) {
    task.status = nextStatus;
    await task.save();
  }

  res.status(200).json({
    success: true,
    message: `Task marked as ${nextStatus.toLowerCase()}.`,
    task: task.toJSON()
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const deletedTask = await Task.findOneAndDelete({
    _id: req.params.id,
    ...activeTaskFilter()
  });

  if (!deletedTask) throw new ApiError(404, "Task not found.");

  res.status(200).json({
    success: true,
    message: "Task deleted successfully."
  });
});

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  completeTask,
  deleteTask
};
