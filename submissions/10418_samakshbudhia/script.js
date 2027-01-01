let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null;

// dom
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let projectError = document.querySelector(".project-error");
let createProjectBtn = document.querySelector(".create-project");
let renameProjectBtn = document.querySelector(".rename-project-btn");
let deleteProjectBtn = document.querySelector(".delete-project-btn");
let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let completionSummary = document.querySelector(".completion-summary");
let emptyState = document.querySelector(".empty-state");
let ticketSearch = document.querySelector(".ticket-search");
let priorityFilter = document.querySelector(".priority-filter");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let createTicketBtn = document.querySelector(".create-ticket");
let modalHeading = document.querySelector("#modal-heading");
let ticketError = document.querySelector(".ticket-error");

function saveData() {
    let data = {
        projects: allProjects,
        nextTicketId: ticketId
    };
    localStorage.setItem("taskManagerData", JSON.stringify(data));
}

function loadData() {
    let savedData = localStorage.getItem("taskManagerData");
    if (savedData === null) return;

    try {
        let data = JSON.parse(savedData);
        allProjects = data.projects || [];
        let highestId = 0;

        for (let i = 0; i < allProjects.length; i++) {
            if (!allProjects[i].tickites) allProjects[i].tickites = [];

            for (let j = 0; j < allProjects[i].tickites.length; j++) {
                let ticket = allProjects[i].tickites[j];
                if (ticket.status !== "Completed" && ticket.status !== "Pending") {
                    ticket.status = "Pending";
                }
                if (ticket.id > highestId) highestId = ticket.id;
            }
        }

        if (typeof data.nextTicketId === "number" && data.nextTicketId > highestId) {
            ticketId = data.nextTicketId;
        } else {
            ticketId = highestId + 1;
        }
    } catch (error) {
        allProjects = [];
        ticketId = 1;
        localStorage.removeItem("taskManagerData");
    }
}

// create
function createProject(name) {
    let newProject = {
        name: name,
        tickites: []
    };

    allProjects.push(newProject);
    saveData();
    return newProject;
}

// validate input
function validateInput(input) {
    let name = input.trim();

    if (name === "") {
        return { valid: false, message: "Project name is required." };
    }
    if (name.length < 3 || name.length > 30) {
        return { valid: false, message: "Project name must contain 3 to 30 characters." };
    }

    for (let i = 0; i < allProjects.length; i++) {
        if (allProjects[i].name.toLowerCase() === name.toLowerCase()) {
            return { valid: false, message: "A project with this name already exists." };
        }
    }

    return { valid: true, name: name };
}

// create a project node
function createProjectNode(name) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

function removeAllChildren(element) {
    while (element.firstChild) {
        element.removeChild(element.firstChild);
    }
}

// render projects
function renderProjects() {
    removeAllChildren(projectList);

    for (let i = 0; i < allProjects.length; i++) {
        let project = allProjects[i];
        let projectNode = createProjectNode(project.name);
        projectList.appendChild(projectNode);

        if (project === activeProject) {
            projectNode.classList.add("active-project");
            projectNode.querySelector("button").setAttribute("aria-pressed", "true");
        }

        projectNode.addEventListener("click", function () {
            selectProject(project, projectNode);
        });
    }
}

createProjectBtn.addEventListener("click", function () {
    let validation = validateInput(projectNameInput.value);

    if (!validation.valid) {
        projectError.innerText = validation.message;
        return;
    }

    let newProject = createProject(validation.name);
    projectNameInput.value = "";
    projectError.innerText = "";
    renderProjects();

    let projectNodes = projectList.querySelectorAll("li");
    selectProject(newProject, projectNodes[projectNodes.length - 1]);
});

// select the active project
function selectProject(project, projectNode) {
    activeProject = project;
    activeProjectName.innerText = activeProject.name;
    openModalBtn.disabled = false;
    renameProjectBtn.disabled = false;
    deleteProjectBtn.disabled = false;
    ticketSearch.disabled = false;
    priorityFilter.disabled = false;
    ticketSearch.value = "";
    priorityFilter.value = "all";

    let allProjectNodes = document.querySelectorAll(".projects li");
    for (let i = 0; i < allProjectNodes.length; i++) {
        allProjectNodes[i].classList.remove("active-project");
        allProjectNodes[i].querySelector("button").setAttribute("aria-pressed", "false");
    }

    projectNode.classList.add("active-project");
    projectNode.querySelector("button").setAttribute("aria-pressed", "true");
    renderTickets();
}

renameProjectBtn.addEventListener("click", function () {
    if (activeProject === null) return;

    let enteredName = window.prompt("Enter a new project name:", activeProject.name);
    if (enteredName === null) return;

    let validationName = enteredName.trim();
    if (validationName === "") {
        window.alert("Project name is required.");
        return;
    }
    if (validationName.length < 3 || validationName.length > 30) {
        window.alert("Project name must contain 3 to 30 characters.");
        return;
    }

    for (let i = 0; i < allProjects.length; i++) {
        if (allProjects[i] !== activeProject &&
            allProjects[i].name.toLowerCase() === validationName.toLowerCase()) {
            window.alert("A project with this name already exists.");
            return;
        }
    }

    activeProject.name = validationName;
    activeProjectName.innerText = validationName;
    saveData();
    renderProjects();
});

deleteProjectBtn.addEventListener("click", function () {
    if (activeProject === null) return;

    let confirmed = window.confirm(
        "Delete this project? All tickets inside it will also be deleted."
    );
    if (!confirmed) return;

    let remainingProjects = [];
    for (let i = 0; i < allProjects.length; i++) {
        if (allProjects[i] !== activeProject) remainingProjects.push(allProjects[i]);
    }

    allProjects = remainingProjects;
    activeProject = null;
    saveData();
    renderProjects();
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    completionSummary.innerText = "";
    removeAllChildren(ticketList);
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;
    openModalBtn.disabled = true;
    renameProjectBtn.disabled = true;
    deleteProjectBtn.disabled = true;
    ticketSearch.value = "";
    ticketSearch.disabled = true;
    priorityFilter.value = "all";
    priorityFilter.disabled = true;
});

// open and close modal
function openModal(ticket) {
    if (activeProject === null) return;
    ticketError.innerText = "";

    if (ticket) {
        editingTicketId = ticket.id;
        modalHeading.innerText = "Edit ticket";
        createTicketBtn.innerText = "Save changes";
        ticketInfo.querySelector("[name='title']").value = ticket.title;
        ticketInfo.querySelector("[name='description']").value = ticket.description;

        let radioButtons = ticketInfo.querySelectorAll("[name='priority']");
        for (let i = 0; i < radioButtons.length; i++) {
            radioButtons[i].checked = radioButtons[i].value === ticket.priority;
        }
    } else {
        editingTicketId = null;
        modalHeading.innerText = "Create ticket";
        createTicketBtn.innerText = "Create ticket";
        ticketInfo.reset();
    }

    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    ticketInfo.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    ticketInfo.reset();
    ticketError.innerText = "";
    openModalBtn.focus();
}

openModalBtn.addEventListener("click", function () {
    openModal();
});

closeModalBtn.addEventListener("click", closeModal);

document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && createTicketModalFlag) closeModal();
});

function validateTicket(title, description, priority) {
    title = title.trim();
    description = description.trim();

    if (title === "") return { valid: false, message: "Ticket title is required." };
    if (title.length < 3 || title.length > 60) {
        return { valid: false, message: "Title must contain 3 to 60 characters." };
    }
    if (description === "") return { valid: false, message: "Ticket description is required." };
    if (description.length < 5 || description.length > 300) {
        return { valid: false, message: "Description must contain 5 to 300 characters." };
    }
    if (priority !== "high" && priority !== "medium" && priority !== "low") {
        return { valid: false, message: "Please select High, Medium or Low priority." };
    }
    if (activeProject === null) {
        return { valid: false, message: "Please select a project first." };
    }

    return {
        valid: true,
        title: title,
        description: description,
        priority: priority
    };
}

// create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: "Pending"
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
    saveData();
}

ticketInfo.addEventListener("submit", function (e) {
    e.preventDefault();
    if (activeProject === null) return;

    let title = ticketInfo.querySelector("[name='title']").value;
    let description = ticketInfo.querySelector("[name='description']").value;
    let checkedPriority = ticketInfo.querySelector("[name='priority']:checked");
    let priority = checkedPriority ? checkedPriority.value : "";
    let validation = validateTicket(title, description, priority);

    if (!validation.valid) {
        ticketError.innerText = validation.message;
        return;
    }

    if (editingTicketId !== null) {
        for (let i = 0; i < activeProject.tickites.length; i++) {
            let ticket = activeProject.tickites[i];
            if (ticket.id === editingTicketId) {
                ticket.title = validation.title;
                ticket.description = validation.description;
                ticket.priority = validation.priority;
                break;
            }
        }
        saveData();
    } else {
        createTicket(validation);
    }

    closeModal();
    renderTickets();
});

// create a ticket node
function createTicketNode(ticket) {
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);
    if (ticket.status === "Completed") ticketNode.classList.add("completed");

    let ticketHeader = document.createElement("div");
    ticketHeader.classList.add("ticket-header");

    let ticketIdNode = document.createElement("span");
    ticketIdNode.classList.add("ticket-id");
    ticketIdNode.innerText = "Ticket #" + ticket.id;

    let ticketPriority = document.createElement("span");
    ticketPriority.classList.add("ticket-priority");
    ticketPriority.innerText =
        ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1);

    ticketHeader.appendChild(ticketIdNode);
    ticketHeader.appendChild(ticketPriority);

    let title = document.createElement("h3");
    title.classList.add("ticket-title");
    title.innerText = ticket.title;

    let description = document.createElement("p");
    description.classList.add("ticket-description");
    description.innerText = ticket.description;

    let statusRow = document.createElement("div");
    statusRow.classList.add("ticket-status-row");
    let statusLabel = document.createElement("span");
    statusLabel.classList.add("status-label");
    statusLabel.innerText = ticket.status || "Pending";
    let statusToggle = document.createElement("label");
    statusToggle.classList.add("status-toggle");
    let statusCheckbox = document.createElement("input");
    statusCheckbox.type = "checkbox";
    statusCheckbox.classList.add("status-checkbox");
    statusCheckbox.checked = ticket.status === "Completed";
    let statusText = document.createElement("span");
    statusText.innerText = "Completed";

    statusToggle.appendChild(statusCheckbox);
    statusToggle.appendChild(statusText);
    statusRow.appendChild(statusLabel);
    statusRow.appendChild(statusToggle);

    let actions = document.createElement("div");
    actions.classList.add("ticket-actions");

    let editTicketBtn = document.createElement("button");
    editTicketBtn.type = "button";
    editTicketBtn.classList.add("edit-ticket-btn", "secondary-btn");
    editTicketBtn.innerText = "Edit";

    let deleteTicketBtn = document.createElement("button");
    deleteTicketBtn.type = "button";
    deleteTicketBtn.classList.add("delete-ticket-btn");
    deleteTicketBtn.innerText = "Delete";

    actions.appendChild(editTicketBtn);
    actions.appendChild(deleteTicketBtn);

    ticketNode.appendChild(ticketHeader);
    ticketNode.appendChild(title);
    ticketNode.appendChild(description);
    ticketNode.appendChild(statusRow);
    ticketNode.appendChild(actions);

    statusCheckbox.addEventListener("change", function () {
        ticket.status = statusCheckbox.checked ? "Completed" : "Pending";
        saveData();
        renderTickets();
    });

    editTicketBtn.addEventListener("click", function () {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", function () {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

// render tickets of the active project only
function renderTickets() {
    removeAllChildren(ticketList);
    if (activeProject === null) return;

    let allTickets = activeProject.tickites;
    let visibleCount = 0;
    let searchMatchCount = 0;
    let completedCount = 0;
    let query = ticketSearch.value.trim().toLowerCase();
    let selectedPriority = priorityFilter.value;

    for (let i = 0; i < allTickets.length; i++) {
        let ticket = allTickets[i];
        if (ticket.status === "Completed") completedCount++;

        let matchesSearch =
            query === "" ||
            ticket.title.toLowerCase().indexOf(query) !== -1 ||
            ticket.description.toLowerCase().indexOf(query) !== -1;
        let matchesPriority =
            selectedPriority === "all" || ticket.priority === selectedPriority;

        if (matchesSearch) searchMatchCount++;
        if (matchesSearch && matchesPriority) {
            ticketList.appendChild(createTicketNode(ticket));
            visibleCount++;
        }
    }

    ticketCount.innerText =
        "Showing " + visibleCount + " of " + allTickets.length + " tickets";
    completionSummary.innerText =
        completedCount + " of " + allTickets.length + " tickets completed";

    if (visibleCount === 0) {
        if (allTickets.length === 0) {
            emptyState.innerText = "No tickets in this project. Create your first ticket!";
        } else if (query !== "" && searchMatchCount === 0) {
            emptyState.innerText = "No matching tickets found";
        } else {
            emptyState.innerText = "No tickets match the selected filter.";
        }
        emptyState.hidden = false;
    } else {
        emptyState.hidden = true;
    }
}

function editTicket(id) {
    if (activeProject === null) return;

    for (let i = 0; i < activeProject.tickites.length; i++) {
        let ticket = activeProject.tickites[i];
        if (ticket.id === id) {
            openModal(ticket);
            break;
        }
    }
}

function deleteTicket(id) {
    if (activeProject === null) return;
    let confirmed = window.confirm("Delete this ticket?");
    if (!confirmed) return;

    let remainingTickets = [];
    for (let i = 0; i < activeProject.tickites.length; i++) {
        if (activeProject.tickites[i].id !== id) {
            remainingTickets.push(activeProject.tickites[i]);
        }
    }

    activeProject.tickites = remainingTickets;
    saveData();
    renderTickets();
}

ticketSearch.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

loadData();
renderProjects();
