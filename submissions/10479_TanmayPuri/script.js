const STORAGE_KEY = "taskManagerData";
const PRIORITIES = ["high", "medium", "low"];

let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null; // null means "create" mode

// dom
const $ = (selector) => document.querySelector(selector);
const projectList = $(".projects");
const projectNameInput = $(".project-name");
const createProjectBtn = $(".create-project");
const projectError = $(".project-error");
const activeProjectName = $(".active-project-name");
const ticketList = $(".tickets");
const ticketCount = $(".ticket-count");
const completionSummary = $(".completion-summary");
const emptyState = $(".empty-state");
const projectActions = $(".project-actions");
const searchInput = $(".search-input");
const priorityFilter = $(".priority-filter");
const modal = $(".create-ticket-modal");
const modalHeading = $("#modal-heading");
const closeModalBtn = $(".close-modal-btn");
const openModalBtn = $(".open-modal-btn");
const ticketForm = $(".ticket-input-form");
const ticketError = $(".ticket-error");
const submitBtn = $(".create-ticket");

// storage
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
        if (!data) return; // first visit
        allProjects = data.projects || [];
        let highestId = 0;
        allProjects.forEach((project) => {
            project.tickites.forEach((ticket) => {
                ticket.status = ticket.status || "pending";
                highestId = Math.max(highestId, ticket.id);
            });
        });
        ticketId = Math.max(data.nextTicketId || 1, highestId + 1);
    } catch (error) {
        console.error("Could not load saved data", error);
    }
}

// validation: return an error message, or "" when valid
function validateProjectName(name, ignoreProject = null) {
    if (name === "") return "Project name cannot be empty.";
    if (name.length < 3 || name.length > 30) return "Project name must be 3–30 characters.";
    const duplicate = allProjects.some(
        (p) => p !== ignoreProject && p.name.toLowerCase() === name.toLowerCase()
    );
    return duplicate ? "A project with this name already exists." : "";
}

function validateTicket({ title, description, priority }) {
    const errors = [];
    if (title.length < 3 || title.length > 60) errors.push("Title must be 3–60 characters.");
    if (description.length < 5 || description.length > 300) errors.push("Description must be 5–300 characters.");
    if (!PRIORITIES.includes(priority)) errors.push("Priority must be High, Medium or Low.");
    if (activeProject === null) errors.push("Select a project first.");
    return errors.join("\n");
}

// projects
function renderProjects() {
    projectList.innerHTML = "";
    allProjects.forEach((project) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        const isActive = project === activeProject;
        button.type = "button";
        button.innerText = project.name;
        button.setAttribute("aria-pressed", String(isActive));
        item.classList.toggle("active-project", isActive);
        item.appendChild(button);
        item.addEventListener("click", () => selectProject(project));
        projectList.appendChild(item);
    });
}

function resetSearchAndFilter() {
    searchInput.value = "";
    priorityFilter.value = "all";
}

function selectProject(project) {
    if (project !== activeProject) resetSearchAndFilter();
    activeProject = project;
    renderProjects();
    renderWorkspace();
}

function addProject() {
    const name = projectNameInput.value.trim();
    const error = validateProjectName(name);
    projectError.innerText = error;
    if (error) return;

    allProjects.push({ name, tickites: [] });
    projectNameInput.value = "";
    saveData();
    renderProjects();
}

function renameProject() {
    if (!activeProject) return;
    let message = "New project name:";
    let value = activeProject.name;

    while (true) {
        const input = prompt(message, value);
        if (input === null) return; // cancelled
        value = input.trim();
        const error = validateProjectName(value, activeProject);
        if (!error) break;
        message = error + "\nNew project name:";
    }

    activeProject.name = value;
    saveData();
    renderProjects();
    renderWorkspace();
}

function deleteProject() {
    if (!activeProject) return;
    if (!confirm(`Delete "${activeProject.name}" and all of its tickets?`)) return;

    allProjects = allProjects.filter((p) => p !== activeProject);
    activeProject = null;
    resetSearchAndFilter();
    saveData();
    renderProjects();
    renderWorkspace();
}

// tickets
function getVisibleTickets() {
    const query = searchInput.value.trim().toLowerCase();
    const priority = priorityFilter.value;
    return activeProject.tickites.filter((ticket) =>
        (priority === "all" || ticket.priority === priority) &&
        (ticket.title.toLowerCase().includes(query) || ticket.description.toLowerCase().includes(query))
    );
}

function renderWorkspace() {
    const hasProject = activeProject !== null;
    openModalBtn.disabled = !hasProject;
    searchInput.disabled = !hasProject;
    priorityFilter.disabled = !hasProject;
    projectActions.hidden = !hasProject;
    ticketList.innerHTML = "";

    if (!hasProject) {
        activeProjectName.innerText = "Select a project";
        ticketCount.innerText = "No active project";
        completionSummary.innerText = "";
        emptyState.innerText = "Create or select a project to view its tickets.";
        emptyState.hidden = false;
        return;
    }

    const all = activeProject.tickites;
    const visible = getVisibleTickets();
    const done = all.filter((t) => t.status === "completed").length;

    activeProjectName.innerText = activeProject.name;
    ticketCount.innerText = `Showing ${visible.length} of ${all.length} tickets`;
    completionSummary.innerText = `${done} of ${all.length} tickets completed`;

    if (all.length === 0) {
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
    } else if (searchInput.value.trim() !== "") {
        emptyState.innerText = "No matching tickets found";
    } else {
        emptyState.innerText = "No tickets match the selected priority.";
    }
    emptyState.hidden = visible.length > 0;

    visible.forEach((ticket) => ticketList.appendChild(createTicketNode(ticket)));
}

function createTicketNode(ticket) {
    const node = document.createElement("div");
    const completed = ticket.status === "completed";
    node.classList.add("ticket-card", "priority-" + ticket.priority);
    node.classList.toggle("completed", completed);

    // Only static HTML here. User input is added with innerText.
    node.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <label class="ticket-status">
            <input class="status-checkbox" type="checkbox" />
            <span></span>
        </label>
        <div class="ticket-actions">
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    node.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    node.querySelector(".ticket-title").innerText = ticket.title;
    node.querySelector(".ticket-description").innerText = ticket.description;
    node.querySelector(".ticket-priority").innerText = ticket.priority;
    node.querySelector(".ticket-status span").innerText = completed ? "Completed" : "Pending";

    const checkbox = node.querySelector(".status-checkbox");
    checkbox.checked = completed;
    checkbox.addEventListener("change", () => {
        ticket.status = checkbox.checked ? "completed" : "pending";
        saveData();
        renderWorkspace();
    });

    node.querySelector(".edit-ticket-btn").addEventListener("click", () => openModal(ticket));
    node.querySelector(".delete-ticket-btn").addEventListener("click", () => deleteTicket(ticket.id));
    return node;
}

function deleteTicket(id) {
    if (!activeProject || !confirm("Delete this ticket?")) return;
    activeProject.tickites = activeProject.tickites.filter((t) => t.id !== id);
    saveData();
    renderWorkspace();
}

// modal: pass a ticket to edit it, or nothing to create one
function openModal(ticket = null) {
    if (!activeProject) return;
    ticketForm.reset();
    ticketError.innerText = "";
    editingTicketId = ticket ? ticket.id : null;
    modalHeading.innerText = ticket ? "Edit ticket" : "Create ticket";
    submitBtn.innerText = ticket ? "Save changes" : "Create ticket";

    if (ticket) {
        ticketForm.elements.title.value = ticket.title;
        ticketForm.elements.description.value = ticket.description;
        ticketForm.elements.priority.value = ticket.priority;
    }

    modal.classList.remove("close-modal");
    ticketForm.elements.title.focus();
}

function closeModal() {
    modal.classList.add("close-modal");
    editingTicketId = null;
    ticketForm.reset();
    ticketError.innerText = "";
    modalHeading.innerText = "Create ticket";
    submitBtn.innerText = "Create ticket";
    openModalBtn.focus();
}

ticketForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const formData = new FormData(ticketForm);
    const data = {
        title: (formData.get("title") || "").trim(),
        description: (formData.get("description") || "").trim(),
        priority: formData.get("priority")
    };

    const error = validateTicket(data);
    ticketError.innerText = error;
    if (error) return;

    if (editingTicketId === null) {
        activeProject.tickites.push({ id: ticketId++, ...data, status: "pending" });
    } else {
        const ticket = activeProject.tickites.find((t) => t.id === editingTicketId);
        Object.assign(ticket, data);
    }

    saveData();
    renderWorkspace();
    closeModal();
});

// events
createProjectBtn.addEventListener("click", addProject);
projectNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addProject();
});
$(".rename-project").addEventListener("click", renameProject);
$(".delete-project").addEventListener("click", deleteProject);
searchInput.addEventListener("input", renderWorkspace);
priorityFilter.addEventListener("change", renderWorkspace);
openModalBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("close-modal")) closeModal();
});

// start
loadData();
renderProjects();
renderWorkspace();