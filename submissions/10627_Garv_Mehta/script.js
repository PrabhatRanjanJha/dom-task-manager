"use strict";

// State is the source of truth. The DOM is rebuilt from this array.
const STORAGE_KEY = "garv-10627-tasks-v1";
const taskForm = document.querySelector("#task-form");
const taskTitle = document.querySelector("#task-title");
const taskPriority = document.querySelector("#task-priority");
const taskDue = document.querySelector("#task-due");
const taskList = document.querySelector("#task-list");
const searchInput = document.querySelector("#task-search");
const statusMessage = document.querySelector("#status");
const editDialog = document.querySelector("#edit-dialog");
const editTitle = document.querySelector("#edit-title");
const editPriority = document.querySelector("#edit-priority");
const editDue = document.querySelector("#edit-due");
let tasks = loadTasks();
let currentFilter = "all";
let editingId = null;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) throw new Error("Invalid saved tasks");
    // Validate storage because it can be changed outside this application.
    const ids = new Set();
    return saved.filter(task => {
      if (!task || typeof task.id !== "string" || ids.has(task.id) ||
          typeof task.title !== "string" || !task.title.trim() || task.title.length > 140 ||
          typeof task.completed !== "boolean" || !["high", "medium", "low"].includes(task.priority) ||
          typeof task.due !== "string" || (task.due && !/^\d{4}-\d{2}-\d{2}$/.test(task.due))) return false;
      ids.add(task.id);
      return true;
    });
  } catch {
    statusMessage.textContent = "Saved tasks could not be read. You can start a new list.";
    return [];
  }
}

function saveTasks(message) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    statusMessage.textContent = message;
  } catch {
    statusMessage.textContent = "Your change is visible, but browser storage is unavailable. Keep this page open.";
  }
  renderTasks();
}

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function createTaskRow(task) {
  const row = document.createElement("li");
  row.className = `task-row${task.completed ? " completed" : ""}`;
  row.dataset.id = task.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark ${task.title} ${task.completed ? "active" : "completed"}`);
  checkbox.dataset.action = "toggle";

  const info = document.createElement("div");
  info.className = "task-info";
  const title = document.createElement("p");
  title.className = "task-title";
  // textContent displays user input as text instead of interpreting HTML.
  title.textContent = task.title;
  const meta = document.createElement("div");
  meta.className = "task-meta";
  const priority = document.createElement("span");
  priority.className = `priority ${task.priority}`;
  priority.textContent = task.priority;
  meta.append(priority);
  if (task.due) {
    const due = document.createElement("time");
    due.dateTime = task.due;
    const overdue = !task.completed && task.due < todayString();
    due.textContent = `${overdue ? "Overdue" : "Due"} · ${task.due}`;
    if (overdue) due.className = "overdue";
    meta.append(due);
  }
  info.append(title, meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";
  for (const action of ["edit", "delete"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = action;
    button.dataset.action = action;
    button.textContent = action === "edit" ? "Edit" : "Delete";
    button.setAttribute("aria-label", `${button.textContent} ${task.title}`);
    actions.append(button);
  }
  row.append(checkbox, info, actions);
  return row;
}

function renderTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = tasks.filter(task => {
    const matchesStatus = currentFilter === "all" || (currentFilter === "completed" ? task.completed : !task.completed);
    return matchesStatus && task.title.toLowerCase().includes(query);
  });
  taskList.replaceChildren(...visible.map(createTaskRow));
  const completed = tasks.filter(task => task.completed).length;
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  document.querySelector("#total-count").textContent = tasks.length;
  document.querySelector("#active-count").textContent = tasks.length - completed;
  document.querySelector("#completed-count").textContent = completed;
  document.querySelector("#visible-count").textContent = `${visible.length} shown`;
  document.querySelector("#progress-label").textContent = `${percent}%`;
  document.querySelector("#task-progress").value = percent;
  const empty = document.querySelector("#empty-state");
  empty.hidden = visible.length > 0;
  empty.querySelector("h3").textContent = tasks.length ? "Nothing here yet." : "A clear space.";
  empty.querySelector("p").textContent = tasks.length ? "Try another filter or search term." : "Add your first task to get started.";
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = taskTitle.value.trim();
  if (!title) {
    statusMessage.textContent = "Please enter a task, not just spaces.";
    taskTitle.focus();
    return;
  }
  tasks.unshift({ id: crypto.randomUUID(), title, priority: taskPriority.value, due: taskDue.value, completed: false });
  taskForm.reset();
  saveTasks("Task added.");
  taskTitle.focus();
});

// Event delegation: one listener handles all current and future task rows.
taskList.addEventListener("click", event => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const row = control.closest(".task-row");
  const task = tasks.find(item => item.id === row.dataset.id);
  if (!task) return;
  if (control.dataset.action === "toggle") {
    task.completed = control.checked;
    saveTasks(task.completed ? "Task completed. Nice work!" : "Task marked active.");
    // Re-rendering replaces controls; restore keyboard focus when possible.
    const updatedRow = [...taskList.children].find(item => item.dataset.id === task.id);
    if (updatedRow) updatedRow.querySelector("input").focus();
    else document.querySelector(`[data-filter="${currentFilter}"]`).focus();
  } else if (control.dataset.action === "delete") {
    const nextId = row.nextElementSibling?.dataset.id || row.previousElementSibling?.dataset.id;
    tasks = tasks.filter(item => item.id !== task.id);
    saveTasks("Task deleted.");
    const nextRow = [...taskList.children].find(item => item.dataset.id === nextId);
    if (nextRow) nextRow.querySelector("button").focus();
    else taskTitle.focus();
  } else {
    editingId = task.id;
    editTitle.value = task.title;
    editPriority.value = task.priority;
    editDue.value = task.due;
    editDialog.showModal();
    editTitle.focus();
  }
});

document.querySelector("#edit-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!editTitle.value.trim()) {
    editTitle.setCustomValidity("Please enter a task, not just spaces.");
    editTitle.reportValidity();
    return;
  }
  const task = tasks.find(item => item.id === editingId);
  if (task) {
    task.title = editTitle.value.trim();
    task.priority = editPriority.value;
    task.due = editDue.value;
    editDialog.close();
    saveTasks("Task updated.");
    const updatedRow = [...taskList.children].find(item => item.dataset.id === task.id);
    if (updatedRow) updatedRow.querySelector(".edit").focus();
    else searchInput.focus();
  }
});
editTitle.addEventListener("input", () => editTitle.setCustomValidity(""));
document.querySelector("#cancel-edit").addEventListener("click", () => editDialog.close());
editDialog.addEventListener("close", () => { editingId = null; editTitle.setCustomValidity(""); });
searchInput.addEventListener("input", renderTasks);
document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    renderTasks();
  });
});
// A second open tab can update the same saved list.
window.addEventListener("storage", event => {
  if (event.key === STORAGE_KEY || event.key === null) { tasks = loadTasks(); renderTasks(); }
});
renderTasks();
