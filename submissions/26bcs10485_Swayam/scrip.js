
const $ = id => document.getElementById(id);


const projectList = $("project-list");
const projectTitle = $("project-title");
const addProjectBtn = $("add-project-btn");
const renameProjectBtn = $("rename-project-btn");
const deleteProjectBtn = $("delete-project-btn");

const addTicketBtn = $("add-ticket-btn");
const searchInput = $("search-input");
const priorityFilter = $("priority-filter");
const ticketList = $("ticket-list");
const ticketCount = $("ticket-count");
const completionSummary = $("completion-summary");

const projectModal = $("project-modal");
const projectForm = $("project-form");
const projectName = $("project-name");
const projectError = $("project-error");
const projectHeading = $("project-modal-heading");
const saveProjectBtn = $("save-project-btn");
const cancelProjectBtn = $("cancel-project-btn");

const ticketModal = $("ticket-modal");
const ticketForm = $("ticket-form");
const ticketTitle = $("ticket-title");
const ticketDescription = $("ticket-description");
const ticketPriority = $("ticket-priority");
const titleError = $("title-error");
const descriptionError = $("description-error");
const priorityError = $("priority-error");
const ticketHeading = $("ticket-modal-heading");
const saveTicketBtn = $("save-ticket-btn");
const cancelTicketBtn = $("cancel-ticket-btn");


const STORAGE_KEY = "task-management-app";

let projects = [];
let activeProjectId = null;
let nextProjectId = 1;
let nextTicketId = 1;

let projectMode = "create";
let ticketMode = "create";
let editingProjectId = null;
let editingTicketId = null;




function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
        projects,
        nextProjectId,
        nextTicketId
    }));
}

function loadData() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (!data || !Array.isArray(data.projects)) return;

        projects = data.projects.map(p => ({
            id: Number(p.id),
            name: String(p.name || ""),
            tickets: Array.isArray(p.tickets)
                ? p.tickets.map(t => ({
                    id: Number(t.id),
                    title: String(t.title || ""),
                    description: String(t.description || ""),
                    priority: ["High", "Medium", "Low"].includes(t.priority)
                        ? t.priority : "Low",
                    status: t.status === "Completed"
                        ? "Completed" : "Pending"
                }))
                : []
        })).filter(p => Number.isFinite(p.id));

        const pIds = projects.map(p => p.id);
        const tIds = projects.flatMap(p => p.tickets.map(t => t.id));

        nextProjectId = Math.max(
            Number(data.nextProjectId) || 1,
            (pIds.length ? Math.max(...pIds) : 0) + 1
        );

        nextTicketId = Math.max(
            Number(data.nextTicketId) || 1,
            (tIds.length ? Math.max(...tIds) : 0) + 1
        );

    } catch {
        projects = [];
    }
}

function getActiveProject() {
    return projects.find(p => p.id === activeProjectId);
}




function resetFilters() {
    searchInput.value = "";
    priorityFilter.value = "All";
}




function openProjectModal() {
    projectModal.style.display = "flex";
}

function closeProjectModal() {
    projectModal.style.display = "none";
    projectForm.reset();
    projectError.textContent = "";
    projectMode = "create";
    editingProjectId = null;
    projectHeading.textContent = "Create Project";
    saveProjectBtn.textContent = "Create Project";
}

addProjectBtn.addEventListener("click", () => {
    projectMode = "create";
    projectForm.reset();
    projectError.textContent = "";
    openProjectModal();
});

function validateProject(name) {
    name = name.trim();

    if (name.length < 3 || name.length > 30)
        return "Name must contain 3 to 30 characters.";

    const duplicate = projects.some(p =>
        p.id !== editingProjectId &&
        p.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) return "Project already exists.";

    return "";
}

projectForm.addEventListener("submit", e => {
    e.preventDefault();

    const name = projectName.value.trim();
    const error = validateProject(name);

    if (error) {
        projectError.textContent = error;
        return;
    }

    if (projectMode === "create") {
        const project = {
            id: nextProjectId++,
            name,
            tickets: []
        };

        projects.push(project);
        activeProjectId = project.id;

    } else {
        const project = projects.find(p => p.id === editingProjectId);
        if (!project) return;
        project.name = name;
    }

    saveData();
    closeProjectModal();
    resetFilters();
    renderProjects();
    renderTickets();
});

cancelProjectBtn.addEventListener("click", closeProjectModal);




renameProjectBtn.addEventListener("click", () => {
    const project = getActiveProject();
    if (!project) return;

    projectMode = "edit";
    editingProjectId = project.id;
    projectName.value = project.name;

    projectHeading.textContent = "Rename Project";
    saveProjectBtn.textContent = "Save Changes";

    openProjectModal();
});




deleteProjectBtn.addEventListener("click", () => {
    const project = getActiveProject();
    if (!project) return;

    if (!confirm(`Delete "${project.name}" and all its tickets?`))
        return;

    projects = projects.filter(p => p.id !== activeProjectId);
    activeProjectId = null;

    resetFilters();
    saveData();
    renderProjects();
    renderTickets();
});


function renderProjects() {
    projectList.innerHTML = "";

    projects.forEach(project => {
        const item = document.createElement("div");
        item.className = "project-item";
        item.dataset.id = project.id;

        if (project.id === activeProjectId)
            item.classList.add("active");

        item.textContent = project.name;
        projectList.appendChild(item);
    });

    const selected = Boolean(getActiveProject());

    renameProjectBtn.disabled = !selected;
    deleteProjectBtn.disabled = !selected;
    addTicketBtn.disabled = !selected;
    searchInput.disabled = !selected;
    priorityFilter.disabled = !selected;

    projectTitle.textContent = selected
        ? getActiveProject().name
        : "Select a Project";
}

projectList.addEventListener("click", e => {
    const item = e.target.closest(".project-item");
    if (!item) return;

    activeProjectId = Number(item.dataset.id);
    resetFilters();
    renderProjects();
    renderTickets();
});




function clearTicketErrors() {
    titleError.textContent = "";
    descriptionError.textContent = "";
    priorityError.textContent = "";
}

function openTicketModal() {
    ticketModal.style.display = "flex";
}

function closeTicketModal() {
    ticketModal.style.display = "none";
    ticketForm.reset();
    clearTicketErrors();

    ticketMode = "create";
    editingTicketId = null;

    ticketHeading.textContent = "Create Ticket";
    saveTicketBtn.textContent = "Create Ticket";
}

addTicketBtn.addEventListener("click", () => {
    if (!getActiveProject()) return;

    ticketMode = "create";
    ticketForm.reset();
    clearTicketErrors();
    openTicketModal();
});

cancelTicketBtn.addEventListener("click", closeTicketModal);




function validateTicket(title, description, priority) {
    clearTicketErrors();

    let valid = true;

    if (title.trim().length < 3 || title.trim().length > 60) {
        titleError.textContent = "Title must contain 3 to 60 characters.";
        valid = false;
    }

    if (description.trim().length < 5 ||
        description.trim().length > 300) {
        descriptionError.textContent =
            "Description must contain 5 to 300 characters.";
        valid = false;
    }

    if (!["High", "Medium", "Low"].includes(priority)) {
        priorityError.textContent = "Select a valid priority.";
        valid = false;
    }

    if (!getActiveProject()) {
        priorityError.textContent = "Select a project first.";
        valid = false;
    }

    return valid;
}




function editTicket(id) {
    const project = getActiveProject();
    if (!project) return;

    const ticket = project.tickets.find(t => t.id === id);
    if (!ticket) return;

    ticketMode = "edit";
    editingTicketId = id;

    ticketTitle.value = ticket.title;
    ticketDescription.value = ticket.description;
    ticketPriority.value = ticket.priority;

    clearTicketErrors();

    ticketHeading.textContent = "Edit Ticket";
    saveTicketBtn.textContent = "Save Changes";

    openTicketModal();
}

ticketForm.addEventListener("submit", e => {
    e.preventDefault();

    const title = ticketTitle.value.trim();
    const description = ticketDescription.value.trim();
    const priority = ticketPriority.value;

    if (!validateTicket(title, description, priority)) return;

    const project = getActiveProject();
    if (!project) return;

    if (ticketMode === "create") {
        project.tickets.push({
            id: nextTicketId++,
            title,
            description,
            priority,
            status: "Pending"
        });

    } else {
        const ticket = project.tickets.find(
            t => t.id === editingTicketId
        );

        if (!ticket) return;

        ticket.title = title;
        ticket.description = description;
        ticket.priority = priority;
    }

    saveData();
    closeTicketModal();
    renderTickets();
});




function deleteTicket(id) {
    const project = getActiveProject();
    if (!project) return;

    const ticket = project.tickets.find(t => t.id === id);
    if (!ticket) return;

    if (!confirm(`Delete "${ticket.title}"?`)) return;

    project.tickets = project.tickets.filter(t => t.id !== id);

    saveData();
    renderTickets();
}

function toggleStatus(id) {
    const project = getActiveProject();
    if (!project) return;

    const ticket = project.tickets.find(t => t.id === id);
    if (!ticket) return;

    ticket.status = ticket.status === "Completed"
        ? "Pending" : "Completed";

    saveData();
    renderTickets();
}




function getFilteredTickets() {
    const project = getActiveProject();
    if (!project) return [];

    const search = searchInput.value.trim().toLowerCase();
    const priority = priorityFilter.value;

    return project.tickets.filter(ticket => {
        const matchesSearch =
            ticket.title.toLowerCase().includes(search) ||
            ticket.description.toLowerCase().includes(search);

        const matchesPriority =
            priority === "All" || ticket.priority === priority;

        return matchesSearch && matchesPriority;
    });
}

searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);




function createTicketCard(ticket) {
    const card = document.createElement("div");
    card.className = `ticket-card ${ticket.priority.toLowerCase()}`;
    card.dataset.id = ticket.id;

    const title = document.createElement("h3");
    title.textContent = ticket.title;

    if (ticket.status === "Completed")
        title.classList.add("completed-title");

    const description = document.createElement("p");
    description.textContent = ticket.description;

    const priority = document.createElement("p");
    priority.className = "ticket-priority";
    priority.textContent = `Priority: ${ticket.priority}`;

    const status = document.createElement("p");
    status.className = "ticket-status";
    status.textContent = `Status: ${ticket.status}`;

    const actions = document.createElement("div");
    actions.className = "ticket-actions";

    const toggle = document.createElement("button");
    toggle.textContent = ticket.status === "Completed"
        ? "Mark Pending" : "Mark Completed";
    toggle.dataset.action = "toggle";

    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.dataset.action = "edit";

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.className = "danger-btn";
    remove.dataset.action = "delete";

    actions.append(toggle, edit, remove);
    card.append(title, description, priority, status, actions);

    return card;
}




function renderTickets() {
    ticketList.innerHTML = "";

    const project = getActiveProject();

    if (!project) {
        ticketCount.textContent = "Showing 0 of 0 tickets";
        completionSummary.textContent = "Completed: 0 | Pending: 0";
        ticketList.innerHTML =
            '<p class="empty-message">Select a project to view tickets.</p>';
        return;
    }

    const allTickets = project.tickets;
    const filtered = getFilteredTickets();

    const completed = allTickets.filter(
        t => t.status === "Completed"
    ).length;

    ticketCount.textContent =
        `Showing ${filtered.length} of ${allTickets.length} tickets`;

    completionSummary.textContent =
        `Completed: ${completed} | Pending: ${allTickets.length - completed}`;

    if (filtered.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = allTickets.length === 0
            ? "No tickets in this project yet."
            : "No matching tickets found.";

        ticketList.appendChild(message);
        return;
    }

    filtered.forEach(ticket => {
        ticketList.appendChild(createTicketCard(ticket));
    });
}




ticketList.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button) return;

    const card = button.closest(".ticket-card");
    if (!card) return;

    const id = Number(card.dataset.id);

    if (button.dataset.action === "edit")
        editTicket(id);

    else if (button.dataset.action === "delete")
        deleteTicket(id);

    else if (button.dataset.action === "toggle")
        toggleStatus(id);
});



projectName.addEventListener("input", () => {
    projectError.textContent = "";
});

ticketTitle.addEventListener("input", () => {
    titleError.textContent = "";
});

ticketDescription.addEventListener("input", () => {
    descriptionError.textContent = "";
});

ticketPriority.addEventListener("change", () => {
    priorityError.textContent = "";
});




projectModal.addEventListener("click", e => {
    if (e.target === projectModal) closeProjectModal();
});

ticketModal.addEventListener("click", e => {
    if (e.target === ticketModal) closeTicketModal();
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
        if (projectModal.style.display === "flex")
            closeProjectModal();

        if (ticketModal.style.display === "flex")
            closeTicketModal();
    }
});




function init() {
    loadData();
    resetFilters();
    renderProjects();
    renderTickets();
}

init();
