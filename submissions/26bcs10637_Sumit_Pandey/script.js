const STORAGE_KEY = "taskManagerData";

let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null;
let searchQuery = "";
let priorityFilter = "all";
let createTicketModalFlag = false;

let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let createProjectBtn = document.querySelector(".create-project");
let projectError = document.querySelector(".project-error");

let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let completionSummary = document.querySelector(".completion-summary");
let emptyState = document.querySelector(".empty-state");

let renameProjectBtn = document.querySelector(".rename-project-btn");
let deleteProjectBtn = document.querySelector(".delete-project-btn");
let renameProjectBox = document.querySelector(".rename-project-box");
let renameProjectInput = document.querySelector(".rename-project-input");
let saveRenameBtn = document.querySelector(".save-rename-btn");
let cancelRenameBtn = document.querySelector(".cancel-rename-btn");
let renameError = document.querySelector(".rename-error");

let searchInput = document.querySelector(".search-tickets");
let priorityFilterSelect = document.querySelector(".priority-filter");

let createTicketModal = document.querySelector(".create-ticket-modal");
let modalHeading = document.querySelector("#modal-heading");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let createTicketBtn = document.querySelector(".create-ticket");
let titleInput = document.querySelector("#title");
let descriptionInput = document.querySelector("#description");

let formError = document.querySelector(".form-error");
let titleError = document.querySelector(".title-error");
let descError = document.querySelector(".desc-error");
let priorityError = document.querySelector(".priority-error");

function showError(element, message) {
    element.innerText = message;
    element.hidden = false;
}

function clearError(element) {
    element.innerText = "";
    element.hidden = true;
}

function clearTicketErrors() {
    clearError(formError);
    clearError(titleError);
    clearError(descError);
    clearError(priorityError);
}

function saveData() {
    let data = {
        projects: allProjects,
        nextTicketId: ticketId
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadData() {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
        let parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.projects)) return;

        let maxId = 0;
        allProjects = parsed.projects.map((project) => {
            let savedTickets = Array.isArray(project.tickets) ? project.tickets : [];
            let normalizedTickets = savedTickets.map((ticket) => {
                if (typeof ticket.id === "number" && ticket.id > maxId) {
                    maxId = ticket.id;
                }
                return {
                    id: ticket.id,
                    title: ticket.title,
                    description: ticket.description,
                    priority: ticket.priority,
                    status: ticket.status === "completed" ? "completed" : "pending"
                };
            });

            return {
                name: project.name,
                tickets: normalizedTickets
            };
        });

        let savedNextId = typeof parsed.nextTicketId === "number" ? parsed.nextTicketId : 1;
        ticketId = Math.max(savedNextId, maxId + 1);
    } catch (error) {
        allProjects = [];
        ticketId = 1;
    }
}

function validateProjectName(rawName, excludeProject) {
    let trimmed = rawName.trim();

    if (trimmed === "") {
        return { valid: false, error: "Project name cannot be empty." };
    }

    if (trimmed.length < 3 || trimmed.length > 30) {
        return { valid: false, error: "Project name must be between 3 and 30 characters." };
    }

    let duplicate = allProjects.some((project) => {
        if (project === excludeProject) return false;
        return project.name.toLowerCase() === trimmed.toLowerCase();
    });

    if (duplicate) {
        return { valid: false, error: "A project with this name already exists." };
    }

    return { valid: true, value: trimmed };
}

function validateTicketForm(titleRaw, descRaw, priority) {
    let errors = {};

    if (activeProject === null) {
        errors.form = "Please select a project first.";
    }

    let title = titleRaw.trim();
    if (title === "") {
        errors.title = "Title cannot be empty.";
    } else if (title.length < 3 || title.length > 60) {
        errors.title = "Title must be between 3 and 60 characters.";
    }

    let description = descRaw.trim();
    if (description === "") {
        errors.description = "Description cannot be empty.";
    } else if (description.length < 5 || description.length > 300) {
        errors.description = "Description must be between 5 and 300 characters.";
    }

    let validPriorities = ["high", "medium", "low"];
    if (!validPriorities.includes(priority)) {
        errors.priority = "Please select a valid priority.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        title,
        description,
        priority
    };
}

function createProject(name) {
    let newProject = {
        name,
        tickets: []
    };

    allProjects.push(newProject);
    saveData();
    return newProject;
}

function createProjectNode(project) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = project.name;
    let isActive = project === activeProject;
    projectButton.setAttribute("aria-pressed", isActive ? "true" : "false");

    if (isActive) {
        projectNode.classList.add("active-project");
    }

    projectButton.addEventListener("click", () => {
        selectProject(project);
    });

    projectNode.appendChild(projectButton);
    return projectNode;
}

function renderProjectsList() {
    projectList.innerHTML = "";
    allProjects.forEach((project) => {
        let projectNode = createProjectNode(project);
        projectList.appendChild(projectNode);
    });
}

function handleCreateProject() {
    let result = validateProjectName(projectNameInput.value, null);
    if (!result.valid) {
        showError(projectError, result.error);
        return;
    }

    clearError(projectError);
    createProject(result.value);
    renderProjectsList();
    projectNameInput.value = "";
}

createProjectBtn.addEventListener("click", handleCreateProject);

projectNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        handleCreateProject();
    }
});

function hideRenameBox() {
    renameProjectBox.hidden = true;
    renameProjectInput.value = "";
    clearError(renameError);
}

function setProjectControlsEnabled(enabled) {
    openModalBtn.disabled = !enabled;
    renameProjectBtn.disabled = !enabled;
    deleteProjectBtn.disabled = !enabled;
    searchInput.disabled = !enabled;
    priorityFilterSelect.disabled = !enabled;
}

function resetWorkspace() {
    activeProject = null;
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    completionSummary.innerText = "";
    completionSummary.hidden = true;
    searchQuery = "";
    searchInput.value = "";
    priorityFilter = "all";
    priorityFilterSelect.value = "all";
    ticketList.innerHTML = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;
    hideRenameBox();
    setProjectControlsEnabled(false);
}

function selectProject(project) {
    activeProject = project;
    activeProjectName.innerText = activeProject.name;
    searchQuery = "";
    searchInput.value = "";
    priorityFilter = "all";
    priorityFilterSelect.value = "all";
    hideRenameBox();
    setProjectControlsEnabled(true);
    renderProjectsList();
    renderTickets();
}

renameProjectBtn.addEventListener("click", () => {
    if (activeProject === null) return;
    renameProjectInput.value = activeProject.name;
    clearError(renameError);
    renameProjectBox.hidden = false;
    renameProjectInput.focus();
});

function handleSaveRename() {
    if (activeProject === null) return;
    let result = validateProjectName(renameProjectInput.value, activeProject);
    if (!result.valid) {
        showError(renameError, result.error);
        return;
    }

    activeProject.name = result.value;
    activeProjectName.innerText = activeProject.name;
    saveData();
    renderProjectsList();
    hideRenameBox();
}

saveRenameBtn.addEventListener("click", handleSaveRename);

cancelRenameBtn.addEventListener("click", () => {
    hideRenameBox();
});

renameProjectInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        handleSaveRename();
    } else if (e.key === "Escape") {
        hideRenameBox();
    }
});

deleteProjectBtn.addEventListener("click", () => {
    if (activeProject === null) return;
    let confirmed = confirm('Delete project "' + activeProject.name + '"? All tickets inside this project will also be deleted.');
    if (!confirmed) return;

    allProjects = allProjects.filter((project) => project !== activeProject);
    resetWorkspace();
    renderProjectsList();
    saveData();
});

searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderTickets();
});

priorityFilterSelect.addEventListener("change", () => {
    priorityFilter = priorityFilterSelect.value;
    renderTickets();
});

function resetModalMode() {
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    ticketInfo.reset();
    clearTicketErrors();
}

function openModal() {
    if (activeProject === null) return;
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    titleInput.focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    resetModalMode();
    if (!openModalBtn.disabled) {
        openModalBtn.focus();
    }
}

openModalBtn.addEventListener("click", () => {
    resetModalMode();
    openModal();
});

closeModalBtn.addEventListener("click", () => {
    closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && createTicketModalFlag) {
        closeModal();
    }
});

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
    activeProject.tickets.push(newTicket);
    saveData();
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTicketErrors();

    let checkedPriority = ticketInfo.querySelector("input[name='priority']:checked");
    let priorityValue = checkedPriority ? checkedPriority.value : "";

    let result = validateTicketForm(titleInput.value, descriptionInput.value, priorityValue);

    if (!result.valid) {
        if (result.errors.form) showError(formError, result.errors.form);
        if (result.errors.title) showError(titleError, result.errors.title);
        if (result.errors.description) showError(descError, result.errors.description);
        if (result.errors.priority) showError(priorityError, result.errors.priority);
        return;
    }

    if (editingTicketId !== null) {
        let ticket = activeProject.tickets.find((item) => item.id === editingTicketId);
        if (ticket) {
            ticket.title = result.title;
            ticket.description = result.description;
            ticket.priority = result.priority;
            saveData();
        }
    } else {
        createTicket({
            title: result.title,
            description: result.description,
            priority: result.priority
        });
    }

    renderTickets();
    closeModal();
});

function toggleTicketStatus(id) {
    if (activeProject === null) return;
    let ticket = activeProject.tickets.find((item) => item.id === id);
    if (!ticket) return;

    ticket.status = ticket.status === "completed" ? "pending" : "completed";
    saveData();
    renderTickets();
}

function createTicketNode(ticket) {
    let status = ticket.status === "completed" ? "completed" : "pending";
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);

    if (status === "completed") {
        ticketNode.classList.add("ticket-completed");
    }

    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <div class="ticket-badges">
                <span class="ticket-status"></span>
                <span class="ticket-priority"></span>
            </div>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <button class="toggle-status-btn secondary-btn" type="button"></button>
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    let statusBadge = ticketNode.querySelector(".ticket-status");
    statusBadge.classList.add("status-" + status);
    statusBadge.innerText = status === "completed" ? "Completed" : "Pending";

    let toggleStatusBtn = ticketNode.querySelector(".toggle-status-btn");
    toggleStatusBtn.innerText = status === "completed" ? "Mark Pending" : "Mark Completed";

    let editTicketBtn = ticketNode.querySelector(".edit-ticket-btn");
    let deleteTicketBtn = ticketNode.querySelector(".delete-ticket-btn");

    toggleStatusBtn.addEventListener("click", () => {
        toggleTicketStatus(ticket.id);
    });

    editTicketBtn.addEventListener("click", () => {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;

    let totalTickets = activeProject.tickets.length;
    let completedTickets = activeProject.tickets.filter((ticket) => ticket.status === "completed").length;
    completionSummary.innerText = completedTickets + " of " + totalTickets + " tickets completed";
    completionSummary.hidden = false;

    let query = searchQuery.trim().toLowerCase();
    let filteredTickets = activeProject.tickets.filter((ticket) => {
        let matchesPriority = priorityFilter === "all" || ticket.priority === priorityFilter;
        let matchesSearch =
            query === "" ||
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);
        return matchesPriority && matchesSearch;
    });

    ticketCount.innerText = "Showing " + filteredTickets.length + " of " + totalTickets + " tickets";

    if (totalTickets === 0) {
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
        emptyState.hidden = false;
    } else if (filteredTickets.length === 0) {
        if (query !== "") {
            emptyState.innerText = "No matching tickets found";
        } else {
            emptyState.innerText = "No tickets match the selected priority filter.";
        }
        emptyState.hidden = false;
    } else {
        emptyState.hidden = true;
    }

    filteredTickets.forEach((ticket) => {
        let ticketNode = createTicketNode(ticket);
        ticketList.appendChild(ticketNode);
    });
}

function editTicket(id) {
    if (activeProject === null) return;
    let ticket = activeProject.tickets.find((item) => item.id === id);
    if (!ticket) return;

    clearTicketErrors();
    editingTicketId = ticket.id;
    modalHeading.innerText = "Edit ticket";
    createTicketBtn.innerText = "Save changes";
    titleInput.value = ticket.title;
    descriptionInput.value = ticket.description;

    let priorityRadio = ticketInfo.querySelector("input[name='priority'][value='" + ticket.priority + "']");
    if (priorityRadio) {
        priorityRadio.checked = true;
    }

    openModal();
}

function deleteTicket(id) {
    if (activeProject === null) return;
    let confirmed = confirm("Are you sure you want to delete this ticket?");
    if (!confirmed) return;

    activeProject.tickets = activeProject.tickets.filter((ticket) => ticket.id !== id);
    saveData();
    renderTickets();
}

loadData();
renderProjectsList();
