let input = document.getElementById("taskInput");
let list = document.getElementById("taskList");
let count = document.getElementById("count");

let tasks = [];
let filter = "all";

function addTask() {
  let text = input.value.trim();

  if (text === "") {
    return;
  }

  tasks.push({ text: text, done: false });
  input.value = "";
  showTasks();
}

function toggleTask(index) {
  tasks[index].done = !tasks[index].done;
  showTasks();
}

function deleteTask(index) {
  tasks.splice(index, 1);
  showTasks();
}

function setFilter(type) {
  filter = type;
  showTasks();
}

function showTasks() {
  list.innerHTML = "";
  let left = 0;

  for (let i = 0; i < tasks.length; i++) {
    let task = tasks[i];

    if (!task.done) {
      left++;
    }

    if (filter === "active" && task.done) {
      continue;
    }

    if (filter === "done" && !task.done) {
      continue;
    }

    let li = document.createElement("li");

    let span = document.createElement("span");
    span.textContent = task.text;
    if (task.done) {
      span.className = "done";
    }
    span.onclick = function () {
      toggleTask(i);
    };

    let delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.className = "delete-btn";
    delBtn.onclick = function () {
      deleteTask(i);
    };

    li.appendChild(span);
    li.appendChild(delBtn);
    list.appendChild(li);
  }

  count.textContent = left + " tasks left";
}

input.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    addTask();
  }
});

showTasks();
