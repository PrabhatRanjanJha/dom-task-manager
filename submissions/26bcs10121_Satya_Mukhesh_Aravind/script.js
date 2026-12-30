let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null;

const projectList = document.querySelector(".projects");
const projectNameInput = document.querySelector(".project-name");
const createProjectBtn = document.querySelector(".create-project");
const projectError = document.querySelector(".project-error");
const renameProjectBtn = document.querySelector(".rename-project-btn");
const deleteProjectBtn = document.querySelector(".delete-project-btn");
const activeProjectName = document.querySelector(".active-project-name");
const ticketList = document.querySelector(".tickets");
const ticketCount = document.querySelector(".ticket-count");
const emptyState = document.querySelector(".empty-state");
const projectSummary = document.querySelector(".project-summary");
const searchInput = document.querySelector(".ticket-search");
const priorityFilter = document.querySelector(".priority-filter");

const createTicketModal = document.querySelector(".create-ticket-modal");
const closeModalBtn = document.querySelector(".close-modal-btn");
const openModalBtn = document.querySelector(".open-modal-btn");
const ticketInfo = document.querySelector(".ticket-input-form");
const modalHeading = document.querySelector("#modal-heading");
const createTicketBtn = document.querySelector(".create-ticket");
const titleInput = ticketInfo.querySelector("[name='title']");
const descriptionInput = ticketInfo.querySelector("[name='description']");

function saveData() {
    localStorage.setItem("taskManagerData", JSON.stringify({
        projects: allProjects,
        nextTicketId: ticketId
    }));
}

function loadData() {
    const saved = localStorage.getItem("taskManagerData");
    if (!saved) return;
    try {
        const data = JSON.parse(saved);
        allProjects = Array.isArray(data.projects) ? data.projects : [];
        allProjects.forEach(project => {
            // Keep compatibility with the starter file's original "tickites" spelling.
            project.tickets = Array.isArray(project.tickets) ? project.tickets :
                (Array.isArray(project.tickites) ? project.tickites : []);
            delete project.tickites;
            project.tickets.forEach(ticket => {
                if (!ticket.status) ticket.status = "pending";
            });
        });
        const largestId = allProjects.flatMap(p => p.tickets).reduce((max, t) => Math.max(max, Number(t.id) || 0), 0);
        ticketId = Math.max(Number(data.nextTicketId) || 1, largestId + 1);
    } catch (error) {
        allProjects = [];
        ticketId = 1;
    }
}

function validateInput(input, excludeProject = null) {
    const name = input.trim();
    if (name.length < 3 || name.length > 30) return "Project name must be 3 to 30 characters long.";
    const duplicate = allProjects.some(project =>
        project !== excludeProject && project.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) return "A project with this name already exists.";
    return "";
}

function createProject(name) {
    const project = { name, tickets: [] };
    allProjects.push(project);
    return project;
}

function renderProjects() {
    projectList.innerHTML = "";
    allProjects.forEach(project => {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.innerText = project.name;
        button.setAttribute("aria-pressed", String(project === activeProject));
        if (project === activeProject) li.classList.add("active-project");
        button.addEventListener("click", () => selectProject(project));
        li.appendChild(button);
        projectList.appendChild(li);
    });
    const hasProject = activeProject !== null;
    renameProjectBtn.disabled = !hasProject;
    deleteProjectBtn.disabled = !hasProject;
}

function selectProject(project) {
    activeProject = project;
    searchInput.value = "";
    priorityFilter.value = "all";
    searchInput.disabled = false;
    priorityFilter.disabled = false;
    openModalBtn.disabled = false;
    activeProjectName.innerText = project.name;
    renderProjects();
    renderTickets();
}

createProjectBtn.addEventListener("click", () => {
    const name = projectNameInput.value.trim();
    const error = validateInput(name);
    projectError.innerText = error;
    if (error) return;
    const project = createProject(name);
    projectNameInput.value = "";
    projectError.innerText = "";
    selectProject(project);
    saveData();
});

projectNameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") createProjectBtn.click();
});

renameProjectBtn.addEventListener("click", () => {
    if (!activeProject) return;
    const newName = prompt("Enter the new project name:", activeProject.name);
    if (newName === null) return;
    const error = validateInput(newName, activeProject);
    if (error) {
        alert(error);
        return;
    }
    activeProject.name = newName.trim();
    activeProjectName.innerText = activeProject.name;
    renderProjects();
    saveData();
});

deleteProjectBtn.addEventListener("click", () => {
    if (!activeProject) return;
    const confirmed = confirm(`Delete "${activeProject.name}" and all its tickets? This cannot be undone.`);
    if (!confirmed) return;
    allProjects = allProjects.filter(project => project !== activeProject);
    activeProject = null;
    searchInput.value = "";
    searchInput.disabled = true;
    priorityFilter.value = "all";
    priorityFilter.disabled = true;
    openModalBtn.disabled = true;
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    projectSummary.innerText = "";
    ticketList.innerHTML = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;
    renderProjects();
    saveData();
});

function clearErrors() {
    ticketInfo.querySelectorAll(".form-error").forEach(node => node.innerText = "");
}

function openModal() {
    if (!activeProject) return;
    createTicketModal.classList.remove("close-modal");
    titleInput.focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    ticketInfo.reset();
    clearErrors();
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    const medium = ticketInfo.querySelector("[value='medium']");
    if (medium) medium.checked = true;
}

openModalBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !createTicketModal.classList.contains("close-modal")) closeModal();
});

function createTicket(data) {
    activeProject.tickets.push({
        id: ticketId++,
        title: data.title,
        description: data.description,
        priority: data.priority,
        status: "pending"
    });
}

ticketInfo.addEventListener("submit", event => {
    event.preventDefault();
    if (!activeProject) {
        ticketInfo.querySelector(".project-ticket-error").innerText = "Please select a project first.";
        return;
    }
    clearErrors();
    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const priority = ticketInfo.querySelector("[name='priority']:checked")?.value;
    let valid = true;

    if (title.length < 3 || title.length > 60) {
        ticketInfo.querySelector(".title-error").innerText = "Title must be 3 to 60 characters long.";
        valid = false;
    }
    if (description.length < 5 || description.length > 300) {
        ticketInfo.querySelector(".description-error").innerText = "Description must be 5 to 300 characters long.";
        valid = false;
    }
    if (!["high", "medium", "low"].includes(priority)) {
        ticketInfo.querySelector(".priority-error").innerText = "Please choose a priority.";
        valid = false;
    }
    if (!valid) return;

    if (editingTicketId !== null) {
        const ticket = activeProject.tickets.find(item => item.id === editingTicketId);
        if (ticket) {
            ticket.title = title;
            ticket.description = description;
            ticket.priority = priority;
        }
    } else {
        createTicket({ title, description, priority });
    }
    saveData();
    renderTickets();
    closeModal();
});

function editTicket(id) {
    const ticket = activeProject?.tickets.find(item => item.id === id);
    if (!ticket) return;
    editingTicketId = id;
    titleInput.value = ticket.title;
    descriptionInput.value = ticket.description;
    ticketInfo.querySelector(`[name="priority"][value="${ticket.priority}"]`).checked = true;
    modalHeading.innerText = "Edit ticket";
    createTicketBtn.innerText = "Save changes";
    createTicketModal.classList.remove("close-modal");
    titleInput.focus();
}

function deleteTicket(id) {
    const ticket = activeProject?.tickets.find(item => item.id === id);
    if (!ticket) return;
    if (!confirm(`Delete ticket "${ticket.title}"?`)) return;
    activeProject.tickets = activeProject.tickets.filter(item => item.id !== id);
    saveData();
    renderTickets();
}

function createTicketNode(ticket) {
    const card = document.createElement("div");
    card.className = `ticket-card priority-${ticket.priority}`;
    if (!ticket.status) ticket.status = "pending";

    const header = document.createElement("div");
    header.className = "ticket-header";
    const id = document.createElement("span");
    id.className = "ticket-id";
    id.innerText = `Ticket #${ticket.id}`;
    const priority = document.createElement("span");
    priority.className = "ticket-priority";
    priority.innerText = ticket.priority;
    header.append(id, priority);

    const title = document.createElement("h3");
    title.className = "ticket-title";
    title.innerText = ticket.title;
    if (ticket.status === "completed") title.classList.add("completed-title");

    const description = document.createElement("p");
    description.className = "ticket-description";
    description.innerText = ticket.description;

    const statusRow = document.createElement("label");
    statusRow.className = "ticket-status";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = ticket.status === "completed";
    const statusText = document.createElement("span");
    statusText.innerText = ticket.status === "completed" ? "Completed" : "Pending";
    checkbox.addEventListener("change", () => {
        ticket.status = checkbox.checked ? "completed" : "pending";
        saveData();
        renderTickets();
    });
    statusRow.append(checkbox, statusText);

    const actions = document.createElement("div");
    actions.className = "ticket-actions";
    const edit = document.createElement("button");
    edit.className = "edit-ticket-btn secondary-btn";
    edit.type = "button";
    edit.innerText = "Edit";
    edit.addEventListener("click", () => editTicket(ticket.id));
    const remove = document.createElement("button");
    remove.className = "delete-ticket-btn";
    remove.type = "button";
    remove.innerText = "Delete";
    remove.addEventListener("click", () => deleteTicket(ticket.id));
    actions.append(edit, remove);
    card.append(header, title, description, statusRow, actions);
    return card;
}

function renderTickets() {
    ticketList.innerHTML = "";
    if (!activeProject) return;

    const allTickets = activeProject.tickets;
    const query = searchInput.value.trim().toLowerCase();
    const filter = priorityFilter.value;
    const filtered = allTickets.filter(ticket => {
        const matchesSearch = ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);
        const matchesPriority = filter === "all" || ticket.priority === filter;
        return matchesSearch && matchesPriority;
    });

    ticketCount.innerText = `Showing ${filtered.length} of ${allTickets.length} tickets`;
    const completed = allTickets.filter(ticket => ticket.status === "completed").length;
    projectSummary.innerText = `Completed: ${completed} / ${allTickets.length} · Pending: ${allTickets.length - completed}`;

    if (filtered.length === 0) {
        emptyState.hidden = false;
        if (allTickets.length === 0) emptyState.innerText = "No tickets in this project. Create your first ticket!";
        else if (query || filter !== "all") emptyState.innerText = "No tickets match your search or filter.";
        else emptyState.innerText = "No tickets to show.";
        return;
    }
    emptyState.hidden = true;
    filtered.forEach(ticket => ticketList.appendChild(createTicketNode(ticket)));
}

searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

loadData();
renderProjects();
if (allProjects.length > 0) {
    selectProject(allProjects[0]);
} else {
    searchInput.disabled = true;
    priorityFilter.disabled = true;
}
