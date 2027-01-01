
// ==========================================
// TASKFLOW - PROJECT MANAGEMENT APPLICATION
// ==========================================


// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const projectList = document.querySelector("#projectList");

const projectModal = document.querySelector("#projectModal");
const ticketModal = document.querySelector("#ticketModal");

const projectForm = document.querySelector("#projectForm");
const ticketForm = document.querySelector("#ticketForm");

const addProjectBtn = document.querySelector("#addProjectBtn");
const createTicketBtn = document.querySelector("#createTicketBtn");

const ticketTableBody = document.querySelector("#ticketTableBody");
const emptyState = document.querySelector("#emptyState");

const searchInput = document.querySelector("#searchInput");
const statusFilter = document.querySelector("#statusFilter");
const priorityFilter = document.querySelector("#priorityFilter");


// ==========================================
// 2. APPLICATION STATE
// ==========================================

let allProjects = JSON.parse(
    localStorage.getItem("taskflow_projects")
) || [];

let activeProject = localStorage.getItem("taskflow_activeProject") || null;


// Generate unique IDs

function generateId() {
    return "ID-" + Date.now() + "-" +
        Math.random().toString(36).substring(2, 7);
}


// Save application state

function saveData() {

    localStorage.setItem(
        "taskflow_projects",
        JSON.stringify(allProjects)
    );

    localStorage.setItem(
        "taskflow_activeProject",
        activeProject || ""
    );
}


// ==========================================
// 3. INITIALIZATION
// ==========================================

function initializeApp() {

    if (allProjects.length > 0) {

        const projectExists = allProjects.some(
            project => project.id === activeProject
        );

        if (!projectExists) {
            activeProject = allProjects[0].id;
        }

    } else {

        const defaultProject = {
            id: generateId(),
            name: "Website Development",
            description: "Manage website development tasks.",
            tickets: []
        };

        allProjects.push(defaultProject);

        activeProject = defaultProject.id;
    }

    saveData();

    document.querySelector("#todayDate").textContent =
        new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    renderApp();
}


// ==========================================
// 4. GET ACTIVE PROJECT
// ==========================================

function getActiveProject() {

    return allProjects.find(
        project => project.id === activeProject
    );
}


// ==========================================
// 5. RENDER APPLICATION
// ==========================================

function renderApp() {

    renderProjects();
    renderProjectDetails();
    renderTickets();
    renderStatistics();

    saveData();
}


// ==========================================
// 6. CREATE PROJECT
// ==========================================

function createProject(name, description) {

    const newProject = {

        id: generateId(),

        name: name.trim(),

        description: description.trim(),

        tickets: []

    };

    allProjects.push(newProject);

    activeProject = newProject.id;

    renderApp();
}


// ==========================================
// 7. RENDER PROJECTS
// ==========================================

function renderProjects() {

    projectList.innerHTML = "";

    allProjects.forEach(project => {

        const li = document.createElement("li");

        li.className = "project-item";

        if (project.id === activeProject) {
            li.classList.add("active");
        }

        const name = document.createElement("span");

        name.className = "project-item-name";

        name.textContent = project.name;

        const deleteBtn = document.createElement("button");

        deleteBtn.className = "delete-project";

        deleteBtn.textContent = "×";

        deleteBtn.title = "Delete project";

        li.append(name, deleteBtn);

        li.addEventListener("click", () => {

            activeProject = project.id;

            // Reset filters when changing projects

            searchInput.value = "";
            statusFilter.value = "all";
            priorityFilter.value = "all";

            renderApp();

        });

        deleteBtn.addEventListener("click", event => {

            event.stopPropagation();

            deleteProject(project.id);

        });

        projectList.appendChild(li);

    });
}


// ==========================================
// 8. DELETE PROJECT
// ==========================================

function deleteProject(projectId) {

    const project = allProjects.find(
        project => project.id === projectId
    );

    if (!project) return;

    const confirmed = confirm(
        `Delete "${project.name}" and all its tickets?`
    );

    if (!confirmed) return;

    allProjects = allProjects.filter(
        project => project.id !== projectId
    );

    if (activeProject === projectId) {

        activeProject = allProjects.length > 0
            ? allProjects[0].id
            : null;

    }

    renderApp();
}


// ==========================================
// 9. RENDER PROJECT DETAILS
// ==========================================

function renderProjectDetails() {

    const project = getActiveProject();

    const title = document.querySelector("#projectTitle");

    const description = document.querySelector("#projectDescription");

    const breadcrumb = document.querySelector("#breadcrumbProject");

    if (!project) {

        title.textContent = "No Projects";

        description.textContent =
            "Create a project to start managing tickets.";

        breadcrumb.textContent = "Dashboard";

        return;
    }

    title.textContent = project.name;

    description.textContent =
        project.description || "Manage your project tickets.";

    breadcrumb.textContent = project.name;
}


// ==========================================
// 10. CREATE TICKET
// ==========================================

function createTicket(data) {

    const project = getActiveProject();

    if (!project) {
        alert("Please create a project first.");
        return;
    }

    const newTicket = {

        id: generateId(),

        title: data.title.trim(),

        description: data.description.trim(),

        assignee: data.assignee.trim(),

        priority: data.priority,

        status: data.status,

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };

    project.tickets.push(newTicket);

    renderApp();
}


// ==========================================
// 11. EDIT TICKET
// ==========================================

function updateTicket(ticketId, data) {

    const project = getActiveProject();

    if (!project) return;

    const ticket = project.tickets.find(
        ticket => ticket.id === ticketId
    );

    if (!ticket) return;

    ticket.title = data.title.trim();

    ticket.description = data.description.trim();

    ticket.assignee = data.assignee.trim();

    ticket.priority = data.priority;

    ticket.status = data.status;

    ticket.updatedAt = new Date().toISOString();

    renderApp();
}


// ==========================================
// 12. DELETE TICKET
// ==========================================

function deleteTicket(ticketId) {

    const project = getActiveProject();

    if (!project) return;

    const confirmed = confirm(
        "Are you sure you want to delete this ticket?"
    );

    if (!confirmed) return;

    project.tickets = project.tickets.filter(
        ticket => ticket.id !== ticketId
    );

    renderApp();
}


// ==========================================
// 13. FORMAT DATE
// ==========================================

function formatDate(date) {

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


// ==========================================
// 14. RENDER TICKETS
// ==========================================

function renderTickets() {

    ticketTableBody.innerHTML = "";

    const project = getActiveProject();

    if (!project) {

        emptyState.style.display = "block";

        return;
    }

    const searchText = searchInput.value.toLowerCase().trim();

    const selectedStatus = statusFilter.value;

    const selectedPriority = priorityFilter.value;


    // Apply filters

    const filteredTickets = project.tickets.filter(ticket => {

        const matchesSearch =
            ticket.title.toLowerCase().includes(searchText) ||
            ticket.description.toLowerCase().includes(searchText) ||
            ticket.assignee.toLowerCase().includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            ticket.status === selectedStatus;

        const matchesPriority =
            selectedPriority === "all" ||
            ticket.priority === selectedPriority;

        return matchesSearch && matchesStatus && matchesPriority;

    });


    // Empty state

    if (filteredTickets.length === 0) {

        emptyState.style.display = "block";

    } else {

        emptyState.style.display = "none";

    }


    // Render each ticket

    filteredTickets.forEach(ticket => {

        const tr = document.createElement("tr");

        const statusClass = ticket.status.replace(/\s+/g, "-");

        const initial = ticket.assignee
            .charAt(0)
            .toUpperCase();

        tr.innerHTML = `
            <td>
                <div class="ticket-name"></div>
                <span class="ticket-id"></span>
            </td>

            <td>
                <div class="assignee">
                    <div class="assignee-avatar"></div>
                    <span class="assignee-name"></span>
                </div>
            </td>

            <td>
                <span class="priority"></span>
            </td>

            <td>
                <span class="status"></span>
            </td>

            <td class="created-date"></td>

            <td>
                <div class="action-buttons">
                    <button class="edit-ticket">Edit</button>
                    <button class="delete-ticket">Delete</button>
                </div>
            </td>
        `;


        // Safely insert user-provided text

        tr.querySelector(".ticket-name").textContent = ticket.title;

        tr.querySelector(".ticket-id").textContent = ticket.id;

        tr.querySelector(".assignee-avatar").textContent = initial;

        tr.querySelector(".assignee-name").textContent = ticket.assignee;

        const priorityElement = tr.querySelector(".priority");

        priorityElement.textContent = ticket.priority;

        priorityElement.classList.add(ticket.priority);

        const statusElement = tr.querySelector(".status");

        statusElement.textContent = ticket.status;

        statusElement.classList.add(statusClass);

        tr.querySelector(".created-date").textContent =
            formatDate(ticket.createdAt);


        // Edit button

        tr.querySelector(".edit-ticket").addEventListener(
            "click",
            () => editTicket(ticket.id)
        );


        // Delete button

        tr.querySelector(".delete-ticket").addEventListener(
            "click",
            () => deleteTicket(ticket.id)
        );


        ticketTableBody.appendChild(tr);

    });

}


// ==========================================
// 15. EDIT TICKET - OPEN MODAL
// ==========================================

function editTicket(ticketId) {

    const project = getActiveProject();

    if (!project) return;

    const ticket = project.tickets.find(
        ticket => ticket.id === ticketId
    );

    if (!ticket) return;

    document.querySelector("#ticketId").value = ticket.id;

    document.querySelector("#ticketTitle").value = ticket.title;

    document.querySelector("#ticketDescription").value =
        ticket.description;

    document.querySelector("#ticketAssignee").value =
        ticket.assignee;

    document.querySelector("#ticketPriority").value =
        ticket.priority;

    document.querySelector("#ticketStatus").value =
        ticket.status;

    document.querySelector("#ticketModalTitle").textContent =
        "Edit Ticket";

    document.querySelector("#saveTicketBtn").textContent =
        "Save Changes";

    openModal("ticketModal");

}


// ==========================================
// 16. RENDER STATISTICS
// ==========================================

function renderStatistics() {

    const project = getActiveProject();

    const tickets = project ? project.tickets : [];

    const total = tickets.length;

    const open = tickets.filter(
        ticket => ticket.status === "Open"
    ).length;

    const inProgress = tickets.filter(
        ticket => ticket.status === "In Progress"
    ).length;

    const completed = tickets.filter(
        ticket => ticket.status === "Closed"
    ).length;


    document.querySelector("#totalTickets").textContent = total;

    document.querySelector("#openTickets").textContent = open;

    document.querySelector("#progressTickets").textContent = inProgress;

    document.querySelector("#completedTickets").textContent = completed;

}


// ==========================================
// 17. OPEN MODAL
// ==========================================

function openModal(modalId) {

    document.querySelector(`#${modalId}`).classList.remove("hidden");

}


// ==========================================
// 18. CLOSE MODAL
// ==========================================

function closeModal(modalId) {

    document.querySelector(`#${modalId}`).classList.add("hidden");

}


// ==========================================
// 19. RESET TICKET FORM
// ==========================================

function resetTicketForm() {

    ticketForm.reset();

    document.querySelector("#ticketId").value = "";

    document.querySelector("#ticketModalTitle").textContent =
        "Create Ticket";

    document.querySelector("#saveTicketBtn").textContent =
        "Create Ticket";

}


// ==========================================
// 20. PROJECT FORM SUBMISSION
// ==========================================

projectForm.addEventListener("submit", event => {

    event.preventDefault();

    const name = document.querySelector("#projectName").value;

    const description = document.querySelector("#projectDesc").value;

    if (!name.trim()) {

        alert("Project name cannot be empty.");

        return;
    }

    createProject(name, description);

    projectForm.reset();

    closeModal("projectModal");

});


// ==========================================
// 21. TICKET FORM SUBMISSION
// ==========================================

ticketForm.addEventListener("submit", event => {

    event.preventDefault();

    const ticketId = document.querySelector("#ticketId").value;

    const data = {

        title: document.querySelector("#ticketTitle").value,

        description: document.querySelector("#ticketDescription").value,

        assignee: document.querySelector("#ticketAssignee").value,

        priority: document.querySelector("#ticketPriority").value,

        status: document.querySelector("#ticketStatus").value

    };


    // Validate fields

    if (
        !data.title.trim() ||
        !data.description.trim() ||
        !data.assignee.trim()
    ) {

        alert("Please fill in all required fields.");

        return;
    }


    // Update existing ticket or create new ticket

    if (ticketId) {

        updateTicket(ticketId, data);

    } else {

        createTicket(data);

    }


    resetTicketForm();

    closeModal("ticketModal");

});


// ==========================================
// 22. OPEN PROJECT MODAL
// ==========================================

addProjectBtn.addEventListener("click", () => {

    projectForm.reset();

    openModal("projectModal");

});


// ==========================================
// 23. OPEN TICKET MODAL
// ==========================================

createTicketBtn.addEventListener("click", () => {

    if (!getActiveProject()) {

        alert("Please create a project first.");

        return;
    }

    resetTicketForm();

    openModal("ticketModal");

});


// ==========================================
// 24. CLOSE BUTTONS
// ==========================================

document.querySelectorAll("[data-close]").forEach(button => {

    button.addEventListener("click", () => {

        const modalId = button.dataset.close;

        closeModal(modalId);

    });

});


// Close modal when clicking outside

document.querySelectorAll(".modal").forEach(modal => {

    modal.addEventListener("click", event => {

        if (event.target === modal) {

            closeModal(modal.id);

        }

    });

});


// Close modal with Escape key

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeModal("projectModal");

        closeModal("ticketModal");

    }

});


// ==========================================
// 25. SEARCH AND FILTER EVENTS
// ==========================================

searchInput.addEventListener("input", renderTickets);

statusFilter.addEventListener("change", renderTickets);

priorityFilter.addEventListener("change", renderTickets);


// ==========================================
// 26. START APPLICATION
// ==========================================

initializeApp();
