"use strict";

/* ==========================================================
   Personal To-Do List - API configuration
   ----------------------------------------------------------
   All task data comes from the Node.js + Express backend.
   No localStorage or sessionStorage is used as a database.
   ========================================================== */

const API_BASE_URL = String(window.TODO_API_BASE_URL || "/api").replace(/\/$/, "");

const EXPIRATION_WINDOW_MS = 24 * 60 * 60 * 1000;
const SOON_THRESHOLD_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10000;

const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

const state = {
  tasks: [],
  editingId: null,
  status: "all",
  priority: "all",
  sort: "created_desc",
  search: "",
  loading: false,
  submitting: false
};

let pendingDeleteId = null;
let messageTimer = null;

const elements = {
  currentDate: document.getElementById("currentDate"),
  currentTime: document.getElementById("currentTime"),
  totalTasks: document.getElementById("totalTasks"),
  pendingTasks: document.getElementById("pendingTasks"),
  completedTasks: document.getElementById("completedTasks"),
  expiringSoon: document.getElementById("expiringSoon"),
  messageRegion: document.getElementById("messageRegion"),
  formPanel: document.getElementById("formPanel"),
  taskForm: document.getElementById("taskForm"),
  formTitle: document.getElementById("formTitle"),
  formSubtitle: document.getElementById("formSubtitle"),
  title: document.getElementById("title"),
  description: document.getElementById("description"),
  category: document.getElementById("category"),
  priority: document.getElementById("priority"),
  dueDate: document.getElementById("dueDate"),
  titleError: document.getElementById("titleError"),
  descriptionError: document.getElementById("descriptionError"),
  dueDateError: document.getElementById("dueDateError"),
  submitButton: document.getElementById("submitButton"),
  cancelEditButton: document.getElementById("cancelEditButton"),
  refreshButton: document.getElementById("refreshButton"),
  searchInput: document.getElementById("searchInput"),
  priorityFilter: document.getElementById("priorityFilter"),
  sortSelect: document.getElementById("sortSelect"),
  loadingState: document.getElementById("loadingState"),
  taskList: document.getElementById("taskList"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyMessage: document.getElementById("emptyMessage"),
  clearFiltersButton: document.getElementById("clearFiltersButton"),
  tasksSummary: document.getElementById("tasksSummary"),
  deleteDialog: document.getElementById("deleteDialog"),
  deleteDialogText: document.getElementById("deleteDialogText")
};

const statusButtons = Array.from(document.querySelectorAll(".filter-btn"));

/* ==========================================================
   Date, text and API response helpers
   ========================================================== */

function parseDate(value) {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(value) {
  const date = parseDate(value);
  if (!date) return "Not set";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function toDateTimeLocalValue(value) {
  const date = parseDate(value);
  if (!date) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function formatDuration(milliseconds) {
  const hasExpired = milliseconds < 0;
  const totalMinutes = Math.floor(Math.abs(milliseconds) / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];

  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);

  return `${parts.join(" ")}${hasExpired ? " ago" : ""}`;
}

function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function getMessageFromPayload(payload, fallback) {
  if (typeof payload === "string" && payload.trim()) return payload.trim();
  if (payload && typeof payload.message === "string") return payload.message;
  if (payload && typeof payload.error === "string") return payload.error;

  if (payload && Array.isArray(payload.errors)) {
    const messages = payload.errors
      .map((error) => (typeof error === "string" ? error : error && error.message))
      .filter(Boolean);
    if (messages.length > 0) return messages.join(", ");
  }

  return fallback;
}

function extractTasks(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload && payload.tasks)) return payload.tasks;
  if (Array.isArray(payload && payload.data)) return payload.data;
  if (Array.isArray(payload && payload.data && payload.data.tasks)) return payload.data.tasks;
  return [];
}

function extractTask(payload) {
  if (!payload) return {};
  if (payload.task) return payload.task;
  if (payload.data && payload.data.task) return payload.data.task;
  if (payload.data && !Array.isArray(payload.data)) return payload.data;
  return payload;
}

function normalizeTask(rawTask) {
  const rawPriority = String((rawTask && rawTask.priority) || "Medium");
  const priority = Object.prototype.hasOwnProperty.call(PRIORITY_RANK, rawPriority)
    ? rawPriority
    : "Medium";

  const rawCompleted =
    (rawTask && (rawTask.completed ?? rawTask.isCompleted ?? rawTask.status)) || false;
  const completed =
    rawCompleted === true ||
    rawCompleted === 1 ||
    ["completed", "true"].includes(String(rawCompleted).toLowerCase());

  return {
    id: String((rawTask && (rawTask._id || rawTask.id)) || ""),
    title: String((rawTask && rawTask.title) || "Untitled task"),
    description: String((rawTask && rawTask.description) || ""),
    category: String((rawTask && rawTask.category) || "Uncategorized"),
    priority,
    dueDate: (rawTask && (rawTask.dueDate || rawTask.due_date)) || null,
    createdAt: (rawTask && (rawTask.createdAt || rawTask.created_at)) || new Date().toISOString(),
    expiresAt:
      (rawTask &&
        (rawTask.expiresAt || rawTask.expires_at || rawTask.expirationDate || rawTask.expiryDate)) ||
      null,
    completed
  };
}

/* ==========================================================
   Fetch API client
   ========================================================== */

async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const headers = { Accept: "application/json", ...(options.headers || {}) };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body,
      credentials: "same-origin",
      signal: controller.signal
    });

    const responseText = await response.text();
    let payload = null;

    if (responseText) {
      try {
        payload = JSON.parse(responseText);
      } catch (error) {
        payload = responseText;
      }
    }

    if (!response.ok) {
      throw new Error(
        getMessageFromPayload(payload, `Request failed (${response.status} ${response.statusText}).`)
      );
    }

    return payload;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The request timed out. Check that the backend server is running.");
    }
    // `error instanceof TypeError` can fail across browser/iframe realms, so
    // also match the error name. This is how fetch reports network failures.
    if (error instanceof TypeError || error.name === "TypeError") {
      throw new Error("Cannot connect to the backend. Check the server URL and CORS settings.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/* ==========================================================
   Clock, messages and form helpers
   ========================================================== */

function updateClock() {
  const now = new Date();

  elements.currentDate.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(now);

  elements.currentTime.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);
}

function showMessage(text, type = "success") {
  window.clearTimeout(messageTimer);

  elements.messageRegion.textContent = text;
  elements.messageRegion.className = `message-region message-${type}`;
  elements.messageRegion.setAttribute("role", type === "error" ? "alert" : "status");
  elements.messageRegion.hidden = false;

  messageTimer = window.setTimeout(() => {
    elements.messageRegion.hidden = true;
  }, 5000);
}

function setFieldError(fieldId, message) {
  const input = elements[fieldId];
  const errorElement = elements[`${fieldId}Error`];

  if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.hidden = !message;
  }
}

function clearFormErrors() {
  ["title", "description", "dueDate"].forEach((fieldId) => setFieldError(fieldId, ""));
}

function validateForm(values) {
  let isValid = true;

  if (!values.title.trim()) {
    setFieldError("title", "Task title is required.");
    isValid = false;
  }

  if (values.description.length > 500) {
    setFieldError("description", "Description cannot be longer than 500 characters.");
    isValid = false;
  }

  if (values.dueDate) {
    const parsedDueDate = new Date(values.dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      setFieldError("dueDate", "Enter a valid due date and time.");
      isValid = false;
    }
  }

  return isValid;
}

function setFormBusy(isBusy, busyLabel = "Saving...") {
  elements.submitButton.disabled = isBusy;
  elements.cancelEditButton.disabled = isBusy;
  elements.submitButton.textContent = isBusy
    ? busyLabel
    : state.editingId
      ? "Update Task"
      : "Add Task";
}

function setButtonBusy(button, isBusy, busyLabel = "Saving...", idleLabel = "") {
  if (!button) return;

  if (isBusy) {
    if (button.dataset.originalText === undefined) {
      button.dataset.originalText = button.textContent.trim();
    }
    button.disabled = true;
    button.textContent = busyLabel;
    button.classList.add("is-busy");
    return;
  }

  button.disabled = false;
  button.textContent = idleLabel || button.dataset.originalText || button.textContent;
  button.classList.remove("is-busy");
  delete button.dataset.originalText;
}

function resetForm() {
  state.editingId = null;
  elements.taskForm.reset();
  elements.priority.value = "Medium";
  elements.formTitle.textContent = "Add New Task";
  elements.formSubtitle.textContent = "Fill in the details to create a task.";
  elements.submitButton.textContent = "Add Task";
  elements.cancelEditButton.hidden = true;
  clearFormErrors();
}

/* ==========================================================
   Expiration helpers
   ----------------------------------------------------------
   If the backend supplies expiresAt, that value is used.
   Otherwise the frontend treats the task as expiring 24 hours
   after it was created.
   ========================================================== */

function getExpirationInfo(task) {
  let expirationDate = parseDate(task.expiresAt);

  if (!expirationDate) {
    const createdAt = parseDate(task.createdAt);
    if (!createdAt) {
      return { level: "unknown", label: "Unknown", message: "" };
    }
    expirationDate = new Date(createdAt.getTime() + EXPIRATION_WINDOW_MS);
  }

  const remaining = expirationDate.getTime() - Date.now();

  if (remaining <= 0) {
    return {
      level: "expired",
      label: `Expired ${formatDuration(remaining)}`,
      message: task.completed ? "" : "This task has expired. Update or delete it.",
      remaining
    };
  }

  if (remaining <= SOON_THRESHOLD_MS) {
    return {
      level: "soon",
      label: `Expires in ${formatDuration(remaining)}`,
      message: task.completed ? "" : "Expires soon. Complete it or update it now.",
      remaining
    };
  }

  return {
    level: "normal",
    label: `Expires in ${formatDuration(remaining)}`,
    message: "",
    remaining
  };
}

function getStatusLabel(task, expirationInfo) {
  if (task.completed) return "Completed";
  return expirationInfo.level === "expired" ? "Expired" : "Pending";
}

function getStatusClass(task, expirationInfo) {
  if (task.completed) return "status-completed";
  return expirationInfo.level === "expired" ? "status-expired" : "status-pending";
}

function getDueDateInfo(task) {
  const dueDate = parseDate(task.dueDate);
  if (!dueDate) return { text: "Not set", variant: "" };

  if (dueDate.getTime() < Date.now() && !task.completed) {
    return { text: `${formatDateTime(dueDate)} (overdue)`, variant: "is-warning" };
  }

  return { text: formatDateTime(dueDate), variant: "" };
}

/* ==========================================================
   Dashboard statistics and filtering
   ========================================================== */

function updateStats() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const expiringSoon = state.tasks.filter(
    (task) => !task.completed && getExpirationInfo(task).level === "soon"
  ).length;

  elements.totalTasks.textContent = String(total);
  elements.pendingTasks.textContent = String(pending);
  elements.completedTasks.textContent = String(completed);
  elements.expiringSoon.textContent = String(expiringSoon);
}

function getVisibleTasks() {
  const searchTerm = state.search.trim().toLowerCase();

  const filtered = state.tasks.filter((task) => {
    const matchesStatus =
      state.status === "all" ||
      (state.status === "completed" && task.completed) ||
      (state.status === "pending" && !task.completed);
    const matchesPriority = state.priority === "all" || task.priority === state.priority;
    const matchesSearch = !searchTerm || task.title.toLowerCase().includes(searchTerm);

    return matchesStatus && matchesPriority && matchesSearch;
  });

  const createdTime = (task) => {
    const date = parseDate(task.createdAt);
    return date ? date.getTime() : 0;
  };

  switch (state.sort) {
    case "created_asc":
      return filtered.sort((a, b) => createdTime(a) - createdTime(b));
    case "priority_desc":
      return filtered.sort(
        (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || createdTime(b) - createdTime(a)
      );
    case "priority_asc":
      return filtered.sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || createdTime(b) - createdTime(a)
      );
    case "created_desc":
    default:
      return filtered.sort((a, b) => createdTime(b) - createdTime(a));
  }
}

function updateFilterButtons() {
  statusButtons.forEach((button) => {
    const isActive = button.dataset.status === state.status;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function clearFilters() {
  state.search = "";
  state.status = "all";
  state.priority = "all";
  state.sort = "created_desc";

  elements.searchInput.value = "";
  elements.priorityFilter.value = "all";
  elements.sortSelect.value = "created_desc";

  updateFilterButtons();
  renderTasks();
}

/* ==========================================================
   Task card creation
   ========================================================== */

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createBadge(text, className) {
  return createElement("span", `badge ${className}`, text);
}

function createMetaItem(label, value, variant, dataset = {}) {
  const item = createElement("div", "meta-item");
  item.append(createElement("span", "meta-label", label));

  const valueElement = createElement("span", "meta-value", value);
  if (variant) valueElement.classList.add(variant);

  Object.keys(dataset).forEach((key) => {
    valueElement.dataset[key] = dataset[key];
  });

  item.append(valueElement);
  return item;
}

function createActionButton(label, className, action, task, ariaLabel) {
  const button = createElement("button", `btn btn-small ${className}`, label);
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = task.id;
  button.setAttribute("aria-label", ariaLabel || `${label}: ${task.title}`);
  return button;
}

function createTaskCard(task) {
  const expirationInfo = getExpirationInfo(task);
  const card = createElement("article", "task-card");
  card.dataset.id = task.id;
  card.dataset.priority = task.priority;

  if (task.completed) card.classList.add("is-completed");
  if (expirationInfo.level === "expired") card.classList.add("is-expired");
  if (expirationInfo.level === "soon") card.classList.add("is-expiring-soon");

  const header = createElement("div", "task-header");
  const titleGroup = createElement("div", "task-title-group");
  titleGroup.append(createElement("h3", "task-title", task.title));

  const badges = createElement("div", "badges");
  const statusBadge = createBadge(
    getStatusLabel(task, expirationInfo),
    `status-badge ${getStatusClass(task, expirationInfo)}`
  );
  statusBadge.dataset.statusId = task.id;

  const priorityBadge = createBadge(task.priority, `priority-badge priority-${task.priority.toLowerCase()}`);
  badges.append(statusBadge, priorityBadge);
  header.append(titleGroup, badges);

  const description = createElement("p", "task-description", task.description || "No description provided.");
  if (!task.description) description.classList.add("is-muted");

  const dueDateInfo = getDueDateInfo(task);

  const expirationVariant =
    expirationInfo.level === "expired"
      ? "is-danger"
      : expirationInfo.level === "soon"
        ? "is-warning"
        : "";

  const meta = createElement("div", "task-meta");
  meta.append(
    createMetaItem("Category", task.category || "Uncategorized"),
    createMetaItem("Due date", dueDateInfo.text, dueDateInfo.variant, { dueId: task.id }),
    createMetaItem("Created", formatDateTime(task.createdAt)),
    createMetaItem("Time to expiration", expirationInfo.label, expirationVariant, {
      expirationId: task.id
    })
  );

  const warning = createElement(
    "p",
    `warning-banner${expirationInfo.level === "expired" ? " is-expired" : ""}`,
    expirationInfo.message
  );
  warning.dataset.warningId = task.id;
  warning.hidden = !expirationInfo.message;

  const actions = createElement("div", "task-actions");
  actions.append(
    createActionButton(
      task.completed ? "Mark Pending" : "Mark Complete",
      "btn-secondary",
      "toggle",
      task,
      `${task.completed ? "Mark as pending" : "Mark as completed"}: ${task.title}`
    ),
    createActionButton("Edit", "btn-ghost", "edit", task, `Edit: ${task.title}`),
    createActionButton("Delete", "btn-danger-soft", "delete", task, `Delete: ${task.title}`)
  );

  card.append(header, description, meta, warning, actions);
  return card;
}

function applyExpirationToCard(card, task) {
  const expirationInfo = getExpirationInfo(task);
  const dueDateInfo = getDueDateInfo(task);

  const dueElement = Array.from(card.querySelectorAll("[data-due-id]")).find(
    (element) => element.dataset.dueId === task.id
  );
  if (dueElement) {
    dueElement.textContent = dueDateInfo.text;
    dueElement.className = "meta-value";
    if (dueDateInfo.variant) dueElement.classList.add(dueDateInfo.variant);
  }

  const expirationElement = Array.from(card.querySelectorAll("[data-expiration-id]")).find(
    (element) => element.dataset.expirationId === task.id
  );
  if (expirationElement) {
    expirationElement.textContent = expirationInfo.label;
    expirationElement.className = "meta-value";
    if (expirationInfo.level === "expired") expirationElement.classList.add("is-danger");
    if (expirationInfo.level === "soon") expirationElement.classList.add("is-warning");
  }

  const warningElement = Array.from(card.querySelectorAll("[data-warning-id]")).find(
    (element) => element.dataset.warningId === task.id
  );
  if (warningElement) {
    warningElement.textContent = expirationInfo.message;
    warningElement.className = "warning-banner";
    if (expirationInfo.level === "expired") warningElement.classList.add("is-expired");
    warningElement.hidden = !expirationInfo.message;
  }

  const statusElement = Array.from(card.querySelectorAll("[data-status-id]")).find(
    (element) => element.dataset.statusId === task.id
  );
  if (statusElement) {
    statusElement.textContent = getStatusLabel(task, expirationInfo);
    statusElement.className = `badge status-badge ${getStatusClass(task, expirationInfo)}`;
  }

  card.classList.toggle("is-completed", task.completed);
  card.classList.toggle("is-expired", expirationInfo.level === "expired");
  card.classList.toggle("is-expiring-soon", expirationInfo.level === "soon");
}

function findCard(id) {
  return Array.from(elements.taskList.querySelectorAll(".task-card")).find(
    (card) => card.dataset.id === id
  );
}

function findActionButton(id, action) {
  return Array.from(elements.taskList.querySelectorAll(`button[data-action="${action}"]`)).find(
    (button) => button.dataset.id === id
  );
}

/* ==========================================================
   Rendering and loading
   ========================================================== */

function renderTasks() {
  updateStats();

  const visibleTasks = getVisibleTasks();
  const hasFilters =
    Boolean(state.search.trim()) || state.status !== "all" || state.priority !== "all";

  elements.taskList.replaceChildren(...visibleTasks.map(createTaskCard));

  elements.emptyState.hidden = visibleTasks.length > 0;
  elements.clearFiltersButton.hidden = !hasFilters;

  if (visibleTasks.length === 0) {
    if (state.tasks.length === 0) {
      elements.emptyTitle.textContent = "No tasks yet";
      elements.emptyMessage.textContent = "Add your first task using the form.";
    } else {
      elements.emptyTitle.textContent = "No matching tasks";
      elements.emptyMessage.textContent = "Try a different search term or clear your filters.";
    }
  }

  if (state.tasks.length === 0) {
    elements.tasksSummary.textContent = "No tasks found";
  } else {
    elements.tasksSummary.textContent = `Showing ${pluralize(visibleTasks.length, "task", "tasks")} of ${state.tasks.length}`;
  }
}

async function loadTasks(options = {}) {
  const showLoading = Boolean(options.showLoading);
  const successMessage = options.successMessage || "";

  if (state.loading) return;

  state.loading = true;
  elements.loadingState.hidden = !showLoading;
  elements.refreshButton.disabled = true;

  try {
    const payload = await apiRequest("/tasks");
    state.tasks = extractTasks(payload).map(normalizeTask).filter((task) => task.id);
    renderTasks();

    if (successMessage) showMessage(successMessage, "success");
  } catch (error) {
    state.tasks = [];
    renderTasks();
    showMessage(error.message, "error");
  } finally {
    elements.loadingState.hidden = true;
    elements.refreshButton.disabled = false;
    state.loading = false;
  }
}

function refreshRelativeTimes() {
  // The backend removes expired tasks via the TTL index. Drop any task that has
  // passed its expiration locally too, so the UI stays in sync between refreshes.
  const activeTasks = state.tasks.filter((task) => {
    const { remaining } = getExpirationInfo(task);
    return typeof remaining !== "number" || remaining > 0;
  });

  if (activeTasks.length !== state.tasks.length) {
    state.tasks = activeTasks;
    renderTasks();
    return;
  }

  state.tasks.forEach((task) => {
    const card = findCard(task.id);
    if (card) applyExpirationToCard(card, task);
  });
  updateStats();
}

/* ==========================================================
   Form and task actions
   ========================================================== */

async function handleSubmit(event) {
  event.preventDefault();

  // Guards against double Enter presses or double clicks while a request is in flight.
  if (state.submitting) return;

  clearFormErrors();

  const values = {
    title: elements.title.value,
    description: elements.description.value,
    category: elements.category.value,
    dueDate: elements.dueDate.value
  };

  if (!validateForm(values)) return;

  const payload = {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category.trim() || "Uncategorized",
    priority: elements.priority.value,
    dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null
  };

  const isEditing = Boolean(state.editingId);

  state.submitting = true;
  setFormBusy(true, isEditing ? "Updating Task..." : "Adding Task...");

  try {
    if (isEditing) {
      await apiRequest(`/tasks/${encodeURIComponent(state.editingId)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showMessage("Task updated successfully.", "success");
    } else {
      await apiRequest("/tasks", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      showMessage("Task added successfully.", "success");
    }

    resetForm();
    await loadTasks();
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    state.submitting = false;
    setFormBusy(false);
  }
}

async function startEdit(id, button) {
  setButtonBusy(button, true, "Loading...");

  try {
    const payload = await apiRequest(`/tasks/${encodeURIComponent(id)}`);
    const task = normalizeTask(extractTask(payload));

    if (!task.id) throw new Error("The task could not be loaded.");

    state.editingId = task.id;
    elements.title.value = task.title;
    elements.description.value = task.description;
    elements.category.value = task.category === "Uncategorized" ? "" : task.category;
    elements.priority.value = task.priority;
    elements.dueDate.value = toDateTimeLocalValue(task.dueDate);

    elements.formTitle.textContent = "Edit Task";
    elements.formSubtitle.textContent = `Update the details for "${task.title}".`;
    elements.submitButton.textContent = "Update Task";
    elements.cancelEditButton.hidden = false;

    clearFormErrors();
    elements.formPanel.scrollIntoView({ behavior: "auto", block: "start" });
    elements.title.focus();
    showMessage("Task loaded for editing. Click Update Task when you are done.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setButtonBusy(button, false, "", "Edit");
  }
}

async function toggleTaskCompletion(id, button) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) {
    showMessage("This task is no longer available. Refresh the list.", "error");
    return;
  }

  const nextCompleted = !task.completed;
  const idleLabel = task.completed ? "Mark Pending" : "Mark Complete";
  const card = findCard(id);

  setButtonBusy(button, true, nextCompleted ? "Completing..." : "Reopening...");

  try {
    await apiRequest(`/tasks/${encodeURIComponent(id)}/complete`, {
      method: "PATCH",
      body: JSON.stringify({ completed: nextCompleted })
    });

    if (card) {
      card.classList.add("is-toggling");
      card.classList.toggle("is-completed", nextCompleted);
      await new Promise((resolve) => window.setTimeout(resolve, 220));
    }

    await loadTasks({
      successMessage: nextCompleted ? "Task marked as completed." : "Task marked as pending."
    });
  } catch (error) {
    if (card) {
      card.classList.remove("is-toggling");
      card.classList.toggle("is-completed", task.completed);
    }
    showMessage(error.message, "error");
  } finally {
    if (card) card.classList.remove("is-toggling");
    setButtonBusy(button, false, "", idleLabel);
  }
}

function requestDelete(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) {
    showMessage("This task is no longer available. Refresh the list.", "error");
    return;
  }

  pendingDeleteId = id;
  elements.deleteDialogText.textContent = `"${task.title}" will be permanently deleted. This cannot be undone.`;

  if (typeof elements.deleteDialog.showModal === "function") {
    elements.deleteDialog.returnValue = "";
    elements.deleteDialog.showModal();
    return;
  }

  const confirmed = window.confirm(`Delete "${task.title}"? This cannot be undone.`);
  if (confirmed) performDelete(id);
}

async function performDelete(id) {
  const button = findActionButton(id, "delete");
  const task = state.tasks.find((item) => item.id === id);
  const taskTitle = task ? task.title : "Task";
  const card = findCard(id);

  setButtonBusy(button, true, "Deleting...");

  try {
    await apiRequest(`/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });

    if (card) {
      card.classList.add("is-removing");
      await new Promise((resolve) => window.setTimeout(resolve, 220));
    }

    if (state.editingId === id) resetForm();

    await loadTasks({ successMessage: `Deleted "${taskTitle}".` });
  } catch (error) {
    if (card) card.classList.remove("is-removing");
    showMessage(error.message, "error");
  } finally {
    setButtonBusy(button, false, "", "Delete");
  }
}

/* ==========================================================
   Event listeners and initialization
   ========================================================== */

function handleTaskListClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const button = target.closest("button[data-action]");
  if (!button || button.disabled) return;

  const { action, id } = button.dataset;

  if (action === "toggle") toggleTaskCompletion(id, button);
  if (action === "edit") startEdit(id, button);
  if (action === "delete") requestDelete(id);
}

/* ==========================================================
   Keyboard navigation for the Add Task form
   ----------------------------------------------------------
   Enter moves: title -> description -> category -> priority
   -> due date -> Add Task button. The form is never submitted
   from an intermediate field. Shift + Enter keeps a newline in
   the description. Pressing Enter on the focused button submits.
   ========================================================== */

const FORM_FIELD_ORDER = ["title", "description", "category", "priority", "dueDate"];

function focusNextFormField(currentField) {
  const index = FORM_FIELD_ORDER.indexOf(currentField.id);
  if (index === -1) return;

  const nextFieldId = FORM_FIELD_ORDER[index + 1];
  const nextElement = nextFieldId ? elements[nextFieldId] : elements.submitButton;

  if (nextElement && typeof nextElement.focus === "function") {
    nextElement.focus();
  }
}

function handleFormKeydown(event) {
  if (event.key !== "Enter" || event.isComposing) return;
  if (event.ctrlKey || event.altKey || event.metaKey) return;

  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  // Shift + Enter is allowed to add a new line inside the description.
  if (target === elements.description && event.shiftKey) return;

  // Let the button submit natively when it has focus.
  if (target === elements.submitButton) return;

  // Only fields in our explicit order participate in Enter navigation.
  if (!FORM_FIELD_ORDER.includes(target.id)) return;

  // Stop the browser from implicitly submitting the form from an input field.
  event.preventDefault();
  focusNextFormField(target);
}

function initializeEvents() {
  elements.taskForm.addEventListener("submit", handleSubmit);
  elements.taskForm.addEventListener("keydown", handleFormKeydown);
  elements.cancelEditButton.addEventListener("click", resetForm);

  elements.refreshButton.addEventListener("click", () => {
    loadTasks({ showLoading: true, successMessage: "Tasks refreshed." });
  });

  elements.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    renderTasks();
  });

  elements.priorityFilter.addEventListener("change", (event) => {
    state.priority = event.target.value;
    renderTasks();
  });

  elements.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderTasks();
  });

  elements.clearFiltersButton.addEventListener("click", clearFilters);
  elements.taskList.addEventListener("click", handleTaskListClick);

  statusButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.status = button.dataset.status;
      updateFilterButtons();
      renderTasks();
    });
  });

  elements.deleteDialog.addEventListener("close", () => {
    const id = pendingDeleteId;
    pendingDeleteId = null;

    if (elements.deleteDialog.returnValue === "delete" && id) {
      performDelete(id);
    }
  });
}

function initializeApp() {
  updateClock();
  window.setInterval(updateClock, 1000);
  window.setInterval(refreshRelativeTimes, 30000);

  initializeEvents();
  loadTasks({ showLoading: true });
}

initializeApp();
