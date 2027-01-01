
var taskInput = document.getElementById("taskInput");
var priority = document.getElementById("priority");
var dueDate = document.getElementById("dueDate");
var addBtn = document.getElementById("addBtn");
var taskList = document.getElementById("taskList");

var tasks = [];
var currentFilter = "all";

// Add task
addBtn.addEventListener("click", function() {

    var taskName = taskInput.value.trim();

    if (taskName === "") {
        alert("Please enter a task!");
        return;
    }

    var task = {
        id: Date.now(),
        name: taskName,
        priority: priority.value,
        date: dueDate.value,
        completed: false
    };

    tasks.push(task);

    taskInput.value = "";
    dueDate.value = "";

    displayTasks();
});

// Display tasks
function displayTasks() {

    taskList.innerHTML = "";

    var filteredTasks = tasks.filter(function(task) {

        if (currentFilter === "pending") {
            return task.completed === false;
        }

        if (currentFilter === "completed") {
            return task.completed === true;
        }

        return true;
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML =
            '<div class="empty">No tasks found!</div>';
    }

    filteredTasks.forEach(function(task) {

        var div = document.createElement("div");

        div.className = task.completed
            ? "task completed"
            : "task";

        var info = document.createElement("div");
        info.className = "task-info";

        var heading = document.createElement("h3");
        heading.textContent = task.name;

        var details = document.createElement("p");

        details.textContent =
            "Priority: " + task.priority +
            " | Due Date: " + (task.date || "Not set");

        info.appendChild(heading);
        info.appendChild(details);

        var actions = document.createElement("div");
        actions.className = "actions";

        var completeBtn = document.createElement("button");

        completeBtn.className = "complete-btn";
        completeBtn.textContent = task.completed
            ? "Undo"
            : "Complete";

        completeBtn.addEventListener("click", function() {
            task.completed = !task.completed;
            displayTasks();
        });

        var deleteBtn = document.createElement("button");

        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", function() {

            tasks = tasks.filter(function(t) {
                return t.id !== task.id;
            });

            displayTasks();
        });

        actions.appendChild(completeBtn);
        actions.appendChild(deleteBtn);

        div.appendChild(info);
        div.appendChild(actions);

        taskList.appendChild(div);
    });

    updateStats();
}

// Update statistics
function updateStats() {

    var total = tasks.length;

    var completed = tasks.filter(function(task) {
        return task.completed;
    }).length;

    var pending = total - completed;

    document.getElementById("totalTasks").textContent = total;

    document.getElementById("completedTasks").textContent =
        completed;

    document.getElementById("pendingTasks").textContent =
        pending;
}

// Filter tasks
var filterButtons = document.querySelectorAll(".filter");

filterButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        filterButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.getAttribute("data-filter");

        displayTasks();
    });
});

// Initial display
displayTasks();
