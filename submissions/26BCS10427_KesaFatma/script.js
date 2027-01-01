console.log("JavaScript is connected!");
function addTask() {
    let input = document.getElementById("taskInput");
    let task = input.value;
    if (task == "") {
        alert("Please enter a task");
        return;
    }
    let li = document.createElement("li");
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.onclick = function() {
        li.classList.toggle("completed");
    };
    let span = document.createElement("span");
    span.innerText = task;
    let deleteBtn = document.createElement("button");
    deleteBtn.innerText = "Delete";
    deleteBtn.onclick = function() {
        li.remove();
    };
    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(deleteBtn);
    document.getElementById("taskList").appendChild(li);
    input.value = "";
}
