let allProjects = []
let activeProject = null;
let ticketId = 1;
const STORAGE_KEY = "taskManagerData";

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects: allProjects, nextTicketId: ticketId }));
    } catch (error) {
        console.error("Could not save data", error);
    }
}

function loadData() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (data && Array.isArray(data.projects)) {
            allProjects = data.projects;
            ticketId = data.nextTicketId || 1;
        }
    } catch (error) {
        console.error("Could not load data", error);
    }
}

// create
function createProject(name) {
    let newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    saveData();
    return newProject;
}

// validate input (returns an error message, or "" when valid)
function validateInput(input, currentProject) {
    const name = input.trim();
    if (name === "") return "Project name is required.";
    if (name.length < 3 || name.length > 30) return "Project name must be 3–30 characters.";
    const duplicate = allProjects.some((project) =>
        project !== currentProject && project.name.toLowerCase() === name.toLowerCase());
    return duplicate ? "A project with this name already exists." : "";
}

// dom
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let createProjectBtn = document.querySelector(".create-project");
let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let emptyState = document.querySelector(".empty-state");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let createTicketBtn = document.querySelector(".create-ticket");
let projectError = document.querySelector(".project-error");
let searchInput = document.querySelector(".search-input");
let priorityFilter = document.querySelector(".priority-filter");
let completionSummary = document.querySelector(".completion-summary");
let renameProjectBtn = document.querySelector(".rename-project-btn");
let deleteProjectBtn = document.querySelector(".delete-project-btn");
let modalHeading = document.querySelector("#modal-heading");
let projectModal = document.querySelector(".project-modal");
let projectModalForm = document.querySelector(".project-modal-form");
let renameInput = document.querySelector(".rename-input");
let renameError = document.querySelector(".rename-error");
let editingId = null;
let confirmAction = null;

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

// render projects
function renderProjects(name, project) {
    let projectNode = createProjectNode(name);
    projectList.appendChild(projectNode);

    projectNode.addEventListener("click", () => {
        selectProject(project, projectNode);
    });
}

createProjectBtn.addEventListener("click", () => {
    let projectName = projectNameInput.value.trim();
    let error = validateInput(projectName);
    projectError.innerText = error;
    if (error) return;

    let newProject = createProject(projectName);
    renderProjects(projectName, newProject);
    projectNameInput.value = "";
});

// select the active project
function selectProject(project, projectNode) {
    activeProject = project;
    activeProjectName.innerText = activeProject.name;
    openModalBtn.disabled = false;

    let allProjectNodes = document.querySelectorAll(".projects li");
    allProjectNodes.forEach((node) => {
        node.classList.remove("active-project");
        node.querySelector("button").setAttribute("aria-pressed", "false");
    });

    projectNode.classList.add("active-project");
    projectNode.querySelector("button").setAttribute("aria-pressed", "true");
    resetControls(false);
    renderTickets();
}

function resetControls(disabled) {
    searchInput.value = "";
    priorityFilter.value = "all";
    searchInput.disabled = disabled;
    priorityFilter.disabled = disabled;
    renameProjectBtn.hidden = disabled;
    deleteProjectBtn.hidden = disabled;
}

searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

// open and close modal
function openModal() {
    if (activeProject === null) return;
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    ticketInfo.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    ticketInfo.reset();
    clearTicketErrors();
    editingId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    openModalBtn.focus();
}

openModalBtn.addEventListener("click", () => {
    openModal();
});

closeModalBtn.addEventListener("click", () => {
    closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && createTicketModalFlag) {
        closeModal();
    }
    if (e.key === "Escape") closeProjectModal();
});

// create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: "pending"
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
    saveData();
}

function clearTicketErrors() {
    ticketInfo.querySelectorAll(".error").forEach((node) => node.innerText = "");
}

function validateTicket(data) {
    const errors = {
        title: data.title.length < 3 || data.title.length > 60 ? "Title must be 3–60 characters." : "",
        description: data.description.length < 5 || data.description.length > 300 ? "Description must be 5–300 characters." : "",
        priority: ["high", "medium", "low"].includes(data.priority) ? "" : "Choose High, Medium or Low."
    };
    for (const field in errors) {
        ticketInfo.querySelector("." + field + "-error").innerText = errors[field];
    }
    return Object.values(errors).every((message) => message === "");
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    if (activeProject === null) return;

    const ticketData = Object.fromEntries(new FormData(ticketInfo));
    ticketData.title = ticketData.title.trim();
    ticketData.description = ticketData.description.trim();
    if (!validateTicket(ticketData)) return;

    if (editingId === null) {
        createTicket(ticketData);
    } else {
        Object.assign(activeProject.tickites.find((t) => t.id === editingId), ticketData);
        saveData();
    }
    renderTickets();
    closeModal();
});

// create a ticket node
function createTicketNode(ticket) {
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);

    // Only static HTML here. Add user input using innerText.
    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-status ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <button class="status-ticket-btn secondary-btn" type="button"></button>
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    const completed = ticket.status === "completed";
    ticketNode.classList.toggle("completed", completed);
    ticketNode.querySelector(".ticket-status").innerText = completed ? "Completed" : "Pending";
    let statusBtn = ticketNode.querySelector(".status-ticket-btn");
    statusBtn.innerText = completed ? "Mark Pending" : "Mark Completed";
    statusBtn.addEventListener("click", () => {
        ticket.status = completed ? "pending" : "completed";
        saveData();
        renderTickets();
    });

    let editTicketBtn = ticketNode.querySelector(".edit-ticket-btn");
    let deleteTicketBtn = ticketNode.querySelector(".delete-ticket-btn");

    editTicketBtn.addEventListener("click", () => {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

// render tickets of the active project only
function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;

    const all = activeProject.tickites;
    const query = searchInput.value.trim().toLowerCase();
    const priority = priorityFilter.value;
    const visible = all.filter((t) =>
        (priority === "all" || t.priority === priority) &&
        (t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)));

    ticketCount.innerText = "Showing " + visible.length + " of " + all.length + " tickets";
    completionSummary.innerText = all.filter((t) => t.status === "completed").length + " of " + all.length + " tickets completed";

    if (all.length === 0) {
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
    } else if (query) {
        emptyState.innerText = "No matching tickets found";
    } else {
        emptyState.innerText = "No " + priority + " priority tickets found.";
    }
    emptyState.hidden = visible.length !== 0;

    visible.forEach((ticket) => ticketList.appendChild(createTicketNode(ticket)));
}

function editTicket(id) {
    const ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;
    editingId = id;
    ticketInfo.elements.title.value = ticket.title;
    ticketInfo.elements.description.value = ticket.description;
    ticketInfo.elements.priority.value = ticket.priority;
    modalHeading.innerText = "Edit ticket";
    createTicketBtn.innerText = "Save changes";
    openModal();
}

function deleteTicket(id) {
    openProjectModal("Delete ticket", "Are you sure you want to delete this ticket?", "Delete", () => {
        activeProject.tickites = activeProject.tickites.filter((t) => t.id !== id);
        saveData();
        renderTickets();
    });
}

// confirmation and rename dialog
function openProjectModal(heading, message, confirmText, action, renameValue) {
    const renaming = renameValue !== undefined;
    document.querySelector("#project-modal-heading").innerText = heading;
    document.querySelector(".project-modal-message").innerText = message;
    document.querySelector(".project-modal-confirm").innerText = confirmText;
    renameInput.hidden = !renaming;
    renameInput.value = renaming ? renameValue : "";
    renameError.innerText = "";
    confirmAction = action;
    projectModal.classList.remove("close-modal");
    (renaming ? renameInput : document.querySelector(".project-modal-cancel")).focus();
}

function closeProjectModal() {
    projectModal.classList.add("close-modal");
    confirmAction = null;
}

document.querySelector(".project-modal-cancel").addEventListener("click", closeProjectModal);

projectModalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (confirmAction && confirmAction() !== false) closeProjectModal();
});

renameProjectBtn.addEventListener("click", () => {
    openProjectModal("Rename Project", "Enter a new project name.", "Rename", () => {
        const error = validateInput(renameInput.value, activeProject);
        renameError.innerText = error;
        if (error) return false;

        activeProject.name = renameInput.value.trim();
        activeProjectName.innerText = activeProject.name;
        document.querySelector(".projects li.active-project button").innerText = activeProject.name;
        saveData();
    }, activeProject.name);
});

deleteProjectBtn.addEventListener("click", () => {
    openProjectModal("Delete Project", "Delete \"" + activeProject.name + "\"? All tickets inside this project will also be deleted.", "Delete", () => {
        allProjects = allProjects.filter((p) => p !== activeProject);
        document.querySelector(".projects li.active-project").remove();
        activeProject = null;
        saveData();
        resetControls(true);
        ticketList.innerHTML = "";
        activeProjectName.innerText = "Select a project";
        ticketCount.innerText = "No active project";
        completionSummary.innerText = "";
        emptyState.innerText = "Create or select a project to view its tickets.";
        emptyState.hidden = false;
        openModalBtn.disabled = true;
    });
});

// restore saved projects
loadData();
allProjects.forEach((project) => renderProjects(project.name, project));
