"use strict";

const STORAGE_KEY = "daymark.tasks.v1";
const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskDate = document.querySelector("#taskDate");
const taskPriority = document.querySelector("#taskPriority");
const validPriorities = ["low", "medium", "high"];
const taskList = document.querySelector("#taskList");
const emptyState = document.querySelector("#emptyState");
const searchInput = document.querySelector("#searchInput");
const taskCount = document.querySelector("#taskCount");
const summaryText = document.querySelector("#summaryText");
const remainingText = document.querySelector("#remainingText");
const progressBar = document.querySelector("#progressBar");
const progressFill = document.querySelector("#progressFill");
const progressText = document.querySelector("#progressText");
const clearCompletedButton = document.querySelector("#clearCompleted");
const todayLabel = document.querySelector("#todayLabel");
const toast = document.querySelector("#toast");

let tasks = loadTasks();
let activeFilter = "all";
let toastTimer;

todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(new Date());

renderTasks();

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskInput.value.trim();
  if (!title) {
    taskInput.focus();
    return;
  }

  const task = {
    id: createId(),
    title,
    dueDate: taskDate.value,
    priority: taskPriority.value,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(task);
  saveTasks();
  renderTasks();
  taskForm.reset();
  taskInput.focus();
  showToast("Task added to your list");
});

taskList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const item = button.closest("[data-task-id]");
  const task = tasks.find((entry) => entry.id === item.dataset.taskId);
  if (!task) return;

  if (button.dataset.action === "toggle") {
    task.completed = !task.completed;
    showToast(task.completed ? "Nice work. Task completed." : "Task marked active");
  }

  if (button.dataset.action === "delete") {
    tasks = tasks.filter((entry) => entry.id !== task.id);
    showToast("Task removed");
  }

  saveTasks();
  renderTasks();
});

document.querySelector(".filters").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;

  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter-button").forEach((filterButton) => {
    const isActive = filterButton === button;
    filterButton.classList.toggle("is-active", isActive);
    filterButton.setAttribute("aria-pressed", String(isActive));
  });
  renderTasks();
});

searchInput.addEventListener("input", renderTasks);

clearCompletedButton.addEventListener("click", () => {
  const completedCount = tasks.filter((task) => task.completed).length;
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
  showToast(`${completedCount} completed ${completedCount === 1 ? "task" : "tasks"} cleared`);
});

function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedTasks)) return [];

    return savedTasks.filter((task) =>
      task && typeof task.id === "string" && typeof task.title === "string"
    ).map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
      priority: validPriorities.includes(task.priority) ? task.priority : "medium",
      completed: Boolean(task.completed),
      createdAt: typeof task.createdAt === "string" ? task.createdAt : ""
    }));
  } catch (error) {
    console.warn("Saved tasks could not be read.", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.warn("Tasks could not be saved in this browser.", error);
    showToast("Could not save. Check browser storage settings.");
  }
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function renderTasks() {
  const searchTerm = searchInput.value.trim().toLocaleLowerCase();
  const visibleTasks = tasks.filter((task) => {
    const matchesFilter = activeFilter === "all"
      || (activeFilter === "active" && !task.completed)
      || (activeFilter === "completed" && task.completed);
    const matchesSearch = task.title.toLocaleLowerCase().includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  taskList.replaceChildren(...visibleTasks.map(createTaskElement));
  emptyState.hidden = visibleTasks.length > 0;

  if (tasks.length === 0) {
    emptyState.querySelector("h3").textContent = "Your list is clear";
    emptyState.querySelector("p").textContent = "Add a task above and it will show up here.";
  } else if (visibleTasks.length === 0) {
    emptyState.querySelector("h3").textContent = "No matching tasks";
    emptyState.querySelector("p").textContent = "Try another search or choose a different filter.";
  }

  const completedCount = tasks.filter((task) => task.completed).length;
  const remainingCount = tasks.length - completedCount;
  const percentage = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  taskCount.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
  summaryText.textContent = tasks.length === 0
    ? "No tasks yet. Add one to get started."
    : `${completedCount} done and ${remainingCount} ${remainingCount === 1 ? "task" : "tasks"} left`;
  remainingText.textContent = remainingCount === 0
    ? (tasks.length === 0 ? "Nothing pending" : "Everything is complete")
    : `${remainingCount} ${remainingCount === 1 ? "task" : "tasks"} remaining`;
  progressFill.style.width = `${percentage}%`;
  progressText.textContent = `${percentage}% complete`;
  progressBar.setAttribute("aria-valuenow", String(percentage));
  clearCompletedButton.hidden = completedCount === 0;
}

function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-complete" : ""}`;
  item.dataset.taskId = task.id;

  const toggleButton = document.createElement("button");
  toggleButton.type = "button";
  toggleButton.className = "check-button";
  toggleButton.dataset.action = "toggle";
  toggleButton.setAttribute("aria-label", `${task.completed ? "Mark active" : "Complete"}: ${task.title}`);
  toggleButton.setAttribute("aria-pressed", String(task.completed));
  toggleButton.textContent = "✓";

  const content = document.createElement("div");
  content.className = "task-content";
  const title = document.createElement("p");
  title.className = "task-title";
  title.textContent = task.title;
  content.append(title);

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `priority-badge priority-${task.priority}`;
  priorityBadge.textContent = `${capitalize(task.priority)} priority`;
  meta.append(priorityBadge);

  if (task.dueDate) {
    const dueDate = document.createElement("span");
    dueDate.className = `due-date${getDateClass(task.dueDate, task.completed)}`;
    dueDate.textContent = `Due ${formatDate(task.dueDate)}`;
    meta.append(dueDate);
  }

  content.append(meta);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-button";
  deleteButton.dataset.action = "delete";
  deleteButton.setAttribute("aria-label", `Delete: ${task.title}`);
  deleteButton.textContent = "Remove";

  item.append(toggleButton, content, deleteButton);
  return item;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function getDateClass(dateString, completed) {
  if (completed) return "";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = dateString.split("-").map(Number);
  const dueDate = new Date(year, month - 1, day);
  dueDate.setHours(0, 0, 0, 0);

  if (dueDate < today) return " is-overdue";
  if (dueDate.getTime() === today.getTime()) return " is-today";
  return "";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}
