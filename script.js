
// Getting HTML Elements

const projectForm = document.getElementById("projectForm");
const projectInput = document.getElementById("projectInput");
const projectList = document.getElementById("projectList");
const projectError = document.getElementById("projectError");

const workspaceTitle = document.getElementById("workspaceTitle");
const workspaceSubtitle = document.getElementById("workspaceSubtitle");

const addTicketBtn = document.getElementById("addTicketBtn");
const renameProjectBtn = document.getElementById("renameProjectBtn");
const deleteProjectBtn = document.getElementById("deleteProjectBtn");

const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");

const ticketList = document.getElementById("ticketList");
const ticketCount = document.getElementById("ticketCount");
const completionSummary = document.getElementById("completionSummary");
const emptyMessage = document.getElementById("emptyMessage");

const ticketModal = document.getElementById("ticketModal");
const ticketForm = document.getElementById("ticketForm");

const modalHeading = document.getElementById("modalHeading");
const submitTicketBtn = document.getElementById("submitTicketBtn");
const closeModalBtn = document.getElementById("closeModalBtn");

const ticketTitle = document.getElementById("ticketTitle");
const ticketDescription = document.getElementById("ticketDescription");
const ticketPriority = document.getElementById("ticketPriority");


// Main Variables

let projects = [];
let activeProjectId = null;
let nextTicketId = 1;
let editingTicketId = null;


// Local Storage

function saveData() {

    localStorage.setItem("taskManagerData", JSON.stringify({
        projects: projects,
        nextTicketId: nextTicketId
    }));

}


function loadData() {

    const savedData = localStorage.getItem("taskManagerData");

    if (savedData) {

        try {

            const data = JSON.parse(savedData);

            if (data && Array.isArray(data.projects)) {

                projects = data.projects;
                nextTicketId = Number(data.nextTicketId) || 1;

                // Restore missing ticket statuses
                projects.forEach(function(project) {

                    project.tickets.forEach(function(ticket) {
                        ticket.status = ticket.status || "Pending";
                    });

                });

            }

        } catch (error) {

            projects = [];
            nextTicketId = 1;

        }

    }

}


// Find Active Project

function getActiveProject() {

    return projects.find(function(project) {
        return project.id === activeProjectId;
    });

}


// Project Validation

function validateProjectName(name, currentProjectId = null) {

    name = name.trim();

    if (name.length < 3 || name.length > 30) {
        return "Project name must contain 3-30 characters.";
    }

    const duplicate = projects.some(function(project) {

        return project.name.toLowerCase() === name.toLowerCase()
            && project.id !== currentProjectId;

    });

    if (duplicate) {
        return "This project name already exists.";
    }

    return "";

}


// Create Project

projectForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = projectInput.value.trim();

    const error = validateProjectName(name);

    if (error) {
        projectError.textContent = error;
        return;
    }

    const project = {
        id: "project-" + Date.now(),
        name: name,
        tickets: []
    };

    projects.push(project);

    activeProjectId = project.id;

    projectInput.value = "";
    projectError.textContent = "";

    searchInput.value = "";
    priorityFilter.value = "All";

    saveData();
    renderProjects();
    renderWorkspace();

});


// Display Projects

function renderProjects() {

    projectList.innerHTML = "";

    projects.forEach(function(project) {

        const div = document.createElement("div");

        div.className = "project-item";

        if (project.id === activeProjectId) {
            div.classList.add("active");
        }

        div.textContent = project.name;

        div.addEventListener("click", function() {

            activeProjectId = project.id;

            searchInput.value = "";
            priorityFilter.value = "All";

            renderProjects();
            renderWorkspace();

        });

        projectList.appendChild(div);

    });

}


// Display Workspace

function renderWorkspace() {

    const project = getActiveProject();

    if (!project) {

        workspaceTitle.textContent = "Welcome!";
        workspaceSubtitle.textContent = "Select or create a project to get started.";

        addTicketBtn.disabled = true;
        renameProjectBtn.disabled = true;
        deleteProjectBtn.disabled = true;

        searchInput.disabled = true;
        priorityFilter.disabled = true;

        ticketList.innerHTML = "";
        ticketCount.textContent = "0 tickets";
        completionSummary.textContent = "0 of 0 tickets completed";

        emptyMessage.textContent = "Select a project to view tickets.";
        emptyMessage.style.display = "block";

        return;

    }

    workspaceTitle.textContent = project.name;
    workspaceSubtitle.textContent = "Manage your project tickets.";

    addTicketBtn.disabled = false;
    renameProjectBtn.disabled = false;
    deleteProjectBtn.disabled = false;

    searchInput.disabled = false;
    priorityFilter.disabled = false;

    renderTickets();

}


// Display Tickets

function renderTickets() {

    const project = getActiveProject();

    if (!project) return;

    ticketList.innerHTML = "";

    let visibleTickets = project.tickets;

    // Search Tickets

    const search = searchInput.value.trim().toLowerCase();

    if (search !== "") {

        visibleTickets = visibleTickets.filter(function(ticket) {

            return ticket.title.toLowerCase().includes(search)
                || ticket.description.toLowerCase().includes(search);

        });

    }


    // Filter by Priority

    const selectedPriority = priorityFilter.value;

    if (selectedPriority !== "All") {

        visibleTickets = visibleTickets.filter(function(ticket) {
            return ticket.priority === selectedPriority;
        });

    }


    // Ticket Count

    ticketCount.textContent =
        "Showing " + visibleTickets.length +
        " of " + project.tickets.length + " tickets";


    // Completion Summary

    const completedTickets = project.tickets.filter(function(ticket) {
        return ticket.status === "Completed";
    }).length;

    completionSummary.textContent =
        completedTickets + " of " + project.tickets.length +
        " tickets completed";


    // Empty Messages

    if (visibleTickets.length === 0) {

        if (project.tickets.length === 0) {
            emptyMessage.textContent = "No tickets in this project yet.";
        } else {
            emptyMessage.textContent = "No matching tickets found.";
        }

        emptyMessage.style.display = "block";

    } else {

        emptyMessage.style.display = "none";

    }


    // Create Ticket Cards

    visibleTickets.forEach(function(ticket) {

        const card = document.createElement("div");

        card.className = "ticket-card";

        if (ticket.status === "Completed") {
            card.classList.add("completed");
        }


        // Title

        const title = document.createElement("h3");
        title.textContent = ticket.title;

        card.appendChild(title);


        // Description

        const description = document.createElement("p");
        description.textContent = ticket.description;

        card.appendChild(description);


        // Priority

        const priority = document.createElement("span");

        priority.className = "priority " + ticket.priority;
        priority.textContent = ticket.priority;

        card.appendChild(priority);


        // Status

        const status = document.createElement("div");

        status.className = "status";
        status.textContent = "Status: " + ticket.status;

        card.appendChild(status);


        // Ticket Buttons

        const actions = document.createElement("div");

        actions.className = "ticket-actions";


        // Complete / Pending Button

        const statusBtn = document.createElement("button");

        statusBtn.className = "secondary-btn small-btn";

        statusBtn.textContent =
            ticket.status === "Completed" ? "Mark Pending" : "Complete";

        statusBtn.addEventListener("click", function() {

            if (ticket.status === "Completed") {
                ticket.status = "Pending";
            } else {
                ticket.status = "Completed";
            }

            saveData();
            renderTickets();

        });


        // Edit Button

        const editBtn = document.createElement("button");

        editBtn.className = "secondary-btn small-btn";
        editBtn.textContent = "Edit";

        editBtn.addEventListener("click", function() {
            openEditModal(ticket);
        });


        // Delete Button

        const deleteBtn = document.createElement("button");

        deleteBtn.className = "delete-btn small-btn";
        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", function() {

            const answer = confirm("Are you sure you want to delete this ticket?");

            if (!answer) return;

            project.tickets = project.tickets.filter(function(item) {
                return item.id !== ticket.id;
            });

            saveData();
            renderTickets();

        });


        actions.appendChild(statusBtn);
        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        card.appendChild(actions);

        ticketList.appendChild(card);

    });

}


// Search Event

searchInput.addEventListener("input", function() {
    renderTickets();
});


// Priority Filter Event

priorityFilter.addEventListener("change", function() {
    renderTickets();
});


// Open Create Ticket Modal

addTicketBtn.addEventListener("click", function() {

    openCreateModal();

});


// Open Create Modal

function openCreateModal() {

    editingTicketId = null;

    ticketForm.reset();
    clearErrors();

    modalHeading.textContent = "Create Ticket";
    submitTicketBtn.textContent = "Create Ticket";

    ticketModal.classList.remove("hidden");

}


// Open Edit Modal

function openEditModal(ticket) {

    editingTicketId = ticket.id;

    ticketTitle.value = ticket.title;
    ticketDescription.value = ticket.description;
    ticketPriority.value = ticket.priority;

    clearErrors();

    modalHeading.textContent = "Edit Ticket";
    submitTicketBtn.textContent = "Save Changes";

    ticketModal.classList.remove("hidden");

}


// Clear Validation Errors

function clearErrors() {

    document.getElementById("titleError").textContent = "";
    document.getElementById("descriptionError").textContent = "";
    document.getElementById("priorityError").textContent = "";

}


// Close Modal

function closeModal() {

    ticketModal.classList.add("hidden");

    ticketForm.reset();
    clearErrors();

    editingTicketId = null;

    modalHeading.textContent = "Create Ticket";
    submitTicketBtn.textContent = "Create Ticket";

}


closeModalBtn.addEventListener("click", closeModal);


// Close Modal by Clicking Outside

ticketModal.addEventListener("click", function(event) {

    if (event.target === ticketModal) {
        closeModal();
    }

});


// Close Modal Using Escape

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape" && !ticketModal.classList.contains("hidden")) {
        closeModal();
    }

});


// Create or Edit Ticket

ticketForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = ticketTitle.value.trim();
    const description = ticketDescription.value.trim();
    const priority = ticketPriority.value;

    clearErrors();

    let valid = true;


    // Title Validation

    if (title.length < 3 || title.length > 60) {

        document.getElementById("titleError").textContent =
            "Title must contain 3-60 characters.";

        valid = false;

    }


    // Description Validation

    if (description.length < 5 || description.length > 300) {

        document.getElementById("descriptionError").textContent =
            "Description must contain 5-300 characters.";

        valid = false;

    }


    // Priority Validation

    if (!["High", "Medium", "Low"].includes(priority)) {

        document.getElementById("priorityError").textContent =
            "Please select a valid priority.";

        valid = false;

    }


    // Project Validation

    const project = getActiveProject();

    if (!project) {
        alert("Please select a project first.");
        return;
    }


    if (!valid) return;


    // Edit Existing Ticket

    if (editingTicketId !== null) {

        const ticket = project.tickets.find(function(item) {
            return item.id === editingTicketId;
        });

        if (!ticket) {
            closeModal();
            return;
        }

        ticket.title = title;
        ticket.description = description;
        ticket.priority = priority;

        // Keep the existing ID and status

    }


    // Create New Ticket

    else {

        const ticket = {
            id: nextTicketId,
            title: title,
            description: description,
            priority: priority,
            status: "Pending"
        };

        project.tickets.push(ticket);

        nextTicketId++;

    }


    saveData();

    closeModal();
    renderTickets();

});


// Rename Project

renameProjectBtn.addEventListener("click", function() {

    const project = getActiveProject();

    if (!project) return;

    const newName = prompt("Enter the new project name:", project.name);

    if (newName === null) return;

    const name = newName.trim();

    const error = validateProjectName(name, project.id);

    if (error) {
        alert(error);
        return;
    }

    project.name = name;

    saveData();
    renderProjects();
    renderWorkspace();

});


// Delete Project

deleteProjectBtn.addEventListener("click", function() {

    const project = getActiveProject();

    if (!project) return;

    const answer = confirm(
        "Are you sure you want to delete this project? All its tickets will also be deleted."
    );

    if (!answer) return;

    projects = projects.filter(function(item) {
        return item.id !== project.id;
    });

    activeProjectId = null;

    searchInput.value = "";
    priorityFilter.value = "All";

    saveData();

    renderProjects();
    renderWorkspace();

});


// Initial Application Setup

loadData();

renderProjects();
renderWorkspace();
