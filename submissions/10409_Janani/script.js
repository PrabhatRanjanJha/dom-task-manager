
var taskInput = document.getElementById("taskInput");
var addBtn = document.getElementById("addBtn");
var taskList = document.getElementById("taskList");

var totalTasks = document.getElementById("totalTasks");
var completedTasks = document.getElementById("completedTasks");
var pendingTasks = document.getElementById("pendingTasks");
var emptyMessage = document.getElementById("emptyMessage");

function updateCount() {

    var total = taskList.children.length;
    var completed = taskList.querySelectorAll(".completed").length;
    var pending = total - completed;

    totalTasks.textContent = total;
    completedTasks.textContent = completed;
    pendingTasks.textContent = pending;

    if (total === 0) {
        emptyMessage.style.display = "block";
    } else {
        emptyMessage.style.display = "none";
    }
}

function addTask() {

    var taskValue = taskInput.value.trim();

    if (taskValue === "") {
        alert("Please enter a task!");
        return;
    }

    var li = document.createElement("li");

    var taskText = document.createElement("span");
    taskText.textContent = taskValue;
    taskText.classList.add("task-text");

    var completeBtn = document.createElement("button");
    completeBtn.textContent = "Complete";
    completeBtn.classList.add("complete-btn");

    var deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.classList.add("delete-btn");

    completeBtn.addEventListener("click", function() {

        taskText.classList.toggle("completed");

        if (taskText.classList.contains("completed")) {
            completeBtn.textContent = "Undo";
        } else {
            completeBtn.textContent = "Complete";
        }

        updateCount();
    });

    deleteBtn.addEventListener("click", function() {

        li.remove();
        updateCount();

    });

    li.appendChild(taskText);
    li.appendChild(completeBtn);
    li.appendChild(deleteBtn);

    taskList.appendChild(li);

    taskInput.value = "";

    updateCount();
}

addBtn.addEventListener("click", addTask);

taskInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        addTask();
    }

});

updateCount();
