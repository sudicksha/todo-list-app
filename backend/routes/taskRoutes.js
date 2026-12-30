const express = require("express");

const {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  completeTask,
  deleteTask
} = require("../controllers/taskController");
const validateObjectId = require("../middleware/validateObjectId");
const {
  validateCreateTask,
  validateUpdateTask,
  validateStatusUpdate
} = require("../middleware/validateTask");

const router = express.Router();

router.get("/", getTasks);
router.post("/", validateCreateTask, createTask);
router.get("/:id", validateObjectId, getTaskById);
router.put("/:id", validateObjectId, validateUpdateTask, updateTask);
router.patch(
  "/:id/complete",
  validateObjectId,
  validateStatusUpdate,
  completeTask
);
router.delete("/:id", validateObjectId, deleteTask);

module.exports = router;
