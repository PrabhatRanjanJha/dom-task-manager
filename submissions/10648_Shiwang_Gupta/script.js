
const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const addTaskBtn = document.getElementById("addTaskBtn");

const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const pendingTasks = document.getElementById("pendingTasks");
const completedTasks = document.getElementById("completedTasks");

const filterButtons = document.querySelectorAll(".filter-btn");

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

let currentFilter = "all";

// Save tasks in localStorage
function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}

// Add a new task
function addTask() {

    const title = taskTitle.value.trim();
    const description = taskDescription.value.trim();
    const priority = taskPriority.value;

    if (title === "") {
        alert("Please enter a task title!");
        return;
    }

    const task = {
        id: Date.now(),
        name: title,
        description: description,
        priority: priority,
        completed: false
    };

    tasks.push(task);

    saveTasks();

    taskTitle.value = "";
    taskDescription.value = "";
    taskPriority.value = "Medium";

    displayTasks();
}

// Display tasks
function displayTasks() {

    taskList.innerHTML = "";

    let filteredTasks = tasks;

    if (currentFilter === "pending") {
        filteredTasks = tasks.filter(task => !task.completed);
    }

    else if (currentFilter === "completed") {
        filteredTasks = tasks.filter(task => task.completed);
    }

    if (filteredTasks.length === 0) {

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No tasks found. Add a new task!";

        taskList.appendChild(message);

    }

    filteredTasks.forEach(task => {

        // Main task card
        const taskCard = document.createElement("div");
        taskCard.className = "task-card";

        // Left side of task
        const taskLeft = document.createElement("div");
        taskLeft.className = "task-left";

        // Checkbox
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        checkbox.addEventListener("change", function () {
            toggleTask(task.id);
        });

        // Task information
        const taskInfo = document.createElement("div");
        taskInfo.className = "task-info";

        if (task.completed) {
            taskInfo.classList.add("completed");
        }

        // Task title
        const title = document.createElement("h3");
        title.textContent = task.name;

        taskInfo.appendChild(title);

        // Task description
        if (task.description) {

            const description = document.createElement("p");
            description.className = "task-description";
            description.textContent = task.description;

            taskInfo.appendChild(description);

        }

        // Priority
        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = task.priority + " Priority";

        taskInfo.appendChild(priority);

        // Add checkbox and information
        taskLeft.appendChild(checkbox);
        taskLeft.appendChild(taskInfo);

        // Delete button
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", function () {
            deleteTask(task.id);
        });

        // Add everything to task card
        taskCard.appendChild(taskLeft);
        taskCard.appendChild(deleteBtn);

        taskList.appendChild(taskCard);

    });

    updateStats();
}

// Mark task as completed or pending
function toggleTask(id) {

    tasks = tasks.map(task => {

        if (task.id === id) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;

    });

    saveTasks();
    displayTasks();
}

// Delete a task
function deleteTask(id) {

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();
    displayTasks();
}

// Update statistics
function updateStats() {

    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    totalTasks.textContent = total;
    pendingTasks.textContent = pending;
    completedTasks.textContent = completed;
}

// Filter tasks
filterButtons.forEach(button => {

    button.addEventListener("click", function () {

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        displayTasks();

    });

});

// Add task button
addTaskBtn.addEventListener("click", addTask);

// Allow Enter to add a task from title input
taskTitle.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        addTask();
    }

});

// Display saved tasks when page loads
displayTasks();
