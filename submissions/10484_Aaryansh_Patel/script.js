let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null;

function createProject(name) {
    let newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    return newProject;
}

function validateInput(input) {
    let cleaned = input.trim();
    if (cleaned === "") {
        return { valid: false, message: "Please enter something before continuing." };
    }
    if (cleaned.length > 100) {
        return { valid: false, message: "Keep it under 100 characters." };
    }
    return { valid: true, value: cleaned };
}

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
let modalHeading = document.querySelector("#modal-heading");

function createProjectNode(name) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

function renderProjects(name, project) {
    let projectNode = createProjectNode(name);
    projectList.appendChild(projectNode);

    projectNode.addEventListener("click", () => {
        selectProject(project, projectNode);
    });
}

createProjectBtn.addEventListener("click", () => {
    let checked = validateInput(projectNameInput.value);
    if (!checked.valid) {
        alert(checked.message);
        return;
    }

    let newProject = createProject(checked.value);
    renderProjects(checked.value, newProject);
    projectNameInput.value = "";
});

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
    renderTickets();
}

function openModal() {
    if (activeProject === null) return;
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
    openModalBtn.focus();
}

openModalBtn.addEventListener("click", () => {
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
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
        priority: ticketData.priority
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    if (activeProject === null) return;

    const formData = new FormData(ticketInfo);
    const ticketData = Object.fromEntries(formData);

    let titleCheck = validateInput(ticketData.title);
    let descCheck = validateInput(ticketData.description);

    if (!titleCheck.valid) {
        alert("Title: " + titleCheck.message);
        return;
    }
    if (!descCheck.valid) {
        alert("Description: " + descCheck.message);
        return;
    }

    ticketData.title = titleCheck.value;
    ticketData.description = descCheck.value;

    if (editingTicketId !== null) {
        let target = activeProject.tickites.find((t) => t.id === editingTicketId);
        if (target) {
            target.title = ticketData.title;
            target.description = ticketData.description;
            target.priority = ticketData.priority;
        }
    } else {
        createTicket(ticketData);
    }

    renderTickets();
    closeModal();
});

function createTicketNode(ticket) {
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);

    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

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

function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;

    ticketCount.innerText = activeProject.tickites.length + " ticket(s)";
    emptyState.innerText = "No tickets in this project. Create your first ticket!";
    emptyState.hidden = activeProject.tickites.length !== 0;

    activeProject.tickites.forEach((ticket) => {
        let ticketNode = createTicketNode(ticket);
        ticketList.appendChild(ticketNode);
    });
}

function editTicket(id) {
    let ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    editingTicketId = id;
    modalHeading.innerText = "Edit ticket";
    createTicketBtn.innerText = "Save changes";

    ticketInfo.querySelector("[name='title']").value = ticket.title;
    ticketInfo.querySelector("[name='description']").value = ticket.description;

    let priorityRadio = ticketInfo.querySelector(`[name='priority'][value='${ticket.priority}']`);
    if (priorityRadio) {
        priorityRadio.checked = true;
    }

    openModal();
}

function deleteTicket(id) {
    activeProject.tickites = activeProject.tickites.filter((t) => t.id !== id);
    renderTickets();
}
