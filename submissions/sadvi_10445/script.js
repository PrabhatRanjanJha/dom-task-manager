

let allProjects = [];
let activeProject = null;
let ticketId = 1;

let createTicketModalFlag = false;
let editing = null;

let projectList = document.querySelector(".projects");

let projectNameInput = document.querySelector(".project-name");

let createProjectBtn = document.querySelector(".create-project");

let activeProjectName = document.querySelector(".active-project-name");

let ticketList = document.querySelector(".tickets");

let ticketCount = document.querySelector(".ticket-count");

let emptyState = document.querySelector(".empty-state");

let createTicketModal = document.querySelector(".create-ticket-modal");

let closeModalBtn = document.querySelector(".close-modal-btn");

let openModalBtn = document.querySelector(".open-modal-btn");

let ticketInfo = document.querySelector(".ticket-input-form");

let createTicketBtn = document.querySelector(".create-ticket");

let search = document.querySelector(".filters input");

let filter = document.querySelector(".filters select");

let summary = document.querySelector(".summary");

let renameBtn = document.querySelector(".rename");

let removeBtn = document.querySelector(".remove");

let projectError = document.querySelector(".project-error");

let ticketError = document.querySelector(".ticket-error");

let heading = document.querySelector("#modal-heading");

let app = document.querySelector(".app");

const storageKey = "class7.taskManager.v1";




function saveData() {

    try {

        let data = {
            allProjects: allProjects,
            ticketId: ticketId
        };

        localStorage.setItem(
            storageKey,
            JSON.stringify(data)
        );

    } catch (error) {

        alert("Could not save changes. Check browser storage settings.");

    }

}



function loadData() {

    try {

        let data = JSON.parse(
            localStorage.getItem(storageKey)
        );

        if (!data) {
            return;
        }

        ticketId = data.ticketId || 1;

        for (let project of data.allProjects) {

           

            project.tickites =
                project.tickites || project.tickets || [];

            delete project.tickets;

            for (let ticket of project.tickites) {

                ticket.completed = ticket.completed === true;

                ticketId = Math.max(
                    ticketId,
                    ticket.id + 1
                );

            }

        }

        allProjects = data.allProjects;

        saveData();

    } catch (error) {

        alert("Saved projects could not be loaded.");

    }

}




function nameError(name, except = null) {

    if (name === "") {

        return "Project name cannot be empty.";

    }

    if (name.length < 3 || name.length > 30) {

        return "Project name must contain 3 to 30 characters.";

    }

    let duplicate = allProjects.some((project) => {

        return (
            project !== except &&
            project.name.toLowerCase() === name.toLowerCase()
        );

    });

    if (duplicate) {

        return "A project with this name already exists.";

    }

    return "";

}



function createProject(name) {

    let newProject = {

        name,
        tickites: []

    };

    allProjects.push(newProject);

    return newProject;

}



createProjectBtn.addEventListener("click", () => {

    let projectName = projectNameInput.value.trim();

    let error = nameError(projectName);

    projectError.textContent = error;

    if (error !== "") {

        return;

    }

    createProject(projectName);

    projectNameInput.value = "";

    projectError.textContent = "";

    saveData();

    renderProjects();

});




projectNameInput.addEventListener("keydown", (e) => {

    if (e.key === "Enter") {

        createProjectBtn.click();

    }

});



function createProjectNode(name) {

    let projectNode = document.createElement("li");

    let projectButton = document.createElement("button");

    projectButton.type = "button";

    projectButton.innerText = name;

    projectButton.setAttribute("aria-pressed", "false");

    projectNode.appendChild(projectButton);

    return projectNode;

}



function renderProjects() {

    projectList.innerHTML = "";

    allProjects.forEach((project) => {

        let projectNode = createProjectNode(project.name);

        if (project === activeProject) {

            projectNode.classList.add("active-project");

            projectNode.querySelector("button")
                .setAttribute("aria-pressed", "true");

        }

        projectNode.addEventListener("click", () => {

            selectProject(project);

        });

        projectList.appendChild(projectNode);

    });

}



function selectProject(project) {

    activeProject = project;

    if (activeProject !== null) {

        activeProjectName.textContent = activeProject.name;

    } else {

        activeProjectName.textContent = "Select a project";

    }


    search.value = "";

    filter.value = "all";


    openModalBtn.disabled = !activeProject;

    search.disabled = !activeProject;

    filter.disabled = !activeProject;

    renameBtn.disabled = !activeProject;

    removeBtn.disabled = !activeProject;

    renderProjects();

    renderTickets();

}



renameBtn.addEventListener("click", () => {

    if (activeProject === null) {

        return;

    }

    let newName = prompt(
        "Enter new project name",
        activeProject.name
    );

    if (newName === null) {

        return;

    }

    newName = newName.trim();

    let error = nameError(newName, activeProject);

    if (error !== "") {

        alert(error);

        return;

    }

    activeProject.name = newName;

    activeProjectName.textContent = newName;

    saveData();

    renderProjects();

});



removeBtn.addEventListener("click", () => {

    if (activeProject === null) {

        return;

    }

    let confirmation = confirm(
        "Are you sure you want to delete " +
        activeProject.name +
        " and all its tickets?"
    );

    if (!confirmation) {

        return;

    }

    allProjects = allProjects.filter((project) => {

        return project !== activeProject;

    });

    saveData();

    selectProject(null);

});



function openModal() {

    if (activeProject === null) {

        return;

    }

    app.inert = true;

    createTicketModal.classList.remove("close-modal");

    createTicketModalFlag = true;

    ticketInfo.querySelector("[name='title']").focus();

}




function closeModal() {

    createTicketModal.classList.add("close-modal");

    createTicketModalFlag = false;

    ticketInfo.reset();

    app.inert = false;

    editing = null;

    heading.textContent = "Create ticket";

    createTicketBtn.textContent = "Create ticket";

    ticketError.textContent = "";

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

});




function createTicket(ticketData) {

    if (activeProject === null) {

        return;

    }

    let newTicket = {

        id: ticketId,

        title: ticketData.title,

        description: ticketData.description,

        priority: ticketData.priority,

        completed: false

    };

    ticketId++;

    activeProject.tickites.push(newTicket);

}




ticketInfo.addEventListener("submit", (e) => {

    e.preventDefault();

    let formData = new FormData(ticketInfo);

    let ticketData = Object.fromEntries(formData);

    ticketData.title = ticketData.title.trim();

    ticketData.description = ticketData.description.trim();

    let errors = [];


    if (activeProject === null) {

        errors.push("Select a project first.");

    }

    

    if (
        ticketData.title.length < 3 ||
        ticketData.title.length > 60
    ) {

        errors.push(
            "Title must contain 3 to 60 characters."
        );

    }

   

    if (
        ticketData.description.length < 5 ||
        ticketData.description.length > 300
    ) {

        errors.push(
            "Description must contain 5 to 300 characters."
        );

    }

   

    let validPriorities = ["high", "medium", "low"];

    if (!validPriorities.includes(ticketData.priority)) {

        errors.push(
            "Please select High, Medium or Low priority."
        );

    }

    

    ticketError.textContent = errors.join(" ");

    if (errors.length > 0) {

        return;

    }

    

    if (editing !== null) {

        editing.title = ticketData.title;

        editing.description = ticketData.description;

        editing.priority = ticketData.priority;

    } else {

        createTicket(ticketData);

    }

    saveData();

    closeModal();

    renderTickets();

});




function editTicket(id) {

    if (activeProject === null) {

        return;

    }

    editing = activeProject.tickites.find((ticket) => {

        return ticket.id === id;

    });

    if (!editing) {

        editing = null;

        return;

    }

    heading.textContent = "Edit ticket";

    createTicketBtn.textContent = "Save changes";

    ticketInfo.elements["title"].value =
        editing.title;

    ticketInfo.elements["description"].value =
        editing.description;

    ticketInfo.elements["priority"].value =
        editing.priority;

    openModal();

}




function deleteTicket(id) {

    if (activeProject === null) {

        return;

    }

    let confirmation = confirm(
        "Are you sure you want to delete ticket #" + id + "?"
    );

    if (!confirmation) {

        return;

    }

    activeProject.tickites = activeProject.tickites.filter(
        (ticket) => {

            return ticket.id !== id;

        }
    );

    saveData();

    renderTickets();

}




function createTicketNode(ticket) {

    let ticketNode = document.createElement("div");

    ticketNode.classList.add(
        "ticket-card",
        "priority-" + ticket.priority
    );

    ticketNode.innerHTML = `

        <div class="ticket-header">

            <span class="ticket-id"></span>

            <span class="ticket-priority"></span>

        </div>

        <h3 class="ticket-title"></h3>

        <p class="ticket-description"></p>

        <label class="status">

            <input type="checkbox">

            <span></span>

        </label>

        <div class="ticket-actions">

            <button
                class="edit-ticket-btn secondary-btn"
                type="button"
            >
                Edit
            </button>

            <button
                class="delete-ticket-btn"
                type="button"
            >
                Delete
            </button>

        </div>

    `;

    ticketNode.querySelector(".ticket-id").innerText =
        "Ticket #" + ticket.id;

    ticketNode.querySelector(".ticket-title").innerText =
        ticket.title;

    ticketNode.querySelector(".ticket-description").innerText =
        ticket.description;

    ticketNode.querySelector(".ticket-priority").innerText =
        ticket.priority;


   

    let editTicketBtn = ticketNode.querySelector(
        ".edit-ticket-btn"
    );

    editTicketBtn.addEventListener("click", () => {

        editTicket(ticket.id);

    });



    let deleteTicketBtn = ticketNode.querySelector(
        ".delete-ticket-btn"
    );

    deleteTicketBtn.addEventListener("click", () => {

        deleteTicket(ticket.id);

    });


    

    let checkbox = ticketNode.querySelector(".status input");

    let statusText = ticketNode.querySelector(".status span");

    checkbox.checked = ticket.completed === true;

    if (ticket.completed) {

        ticketNode.classList.add("completed");

        statusText.textContent = "Completed";

    } else {

        statusText.textContent = "Pending";

    }

    checkbox.addEventListener("change", () => {

        ticket.completed = checkbox.checked;

        saveData();

        renderTickets();

    });

    return ticketNode;

}



function renderTickets() {

    ticketList.innerHTML = "";

    emptyState.hidden = false;

   

    if (activeProject === null) {

        ticketCount.textContent = "No active project";

        summary.textContent = "";

        emptyState.textContent =
            "Create or select a project to view its tickets.";

        return;

    }

    let tickites = activeProject.tickites;

    let searchValue = search.value.trim().toLowerCase();

    let selectedPriority = filter.value;

  
    let visibleTickets = tickites.filter((ticket) => {

        let titleMatch = ticket.title
            .toLowerCase()
            .includes(searchValue);

        let descriptionMatch = ticket.description
            .toLowerCase()
            .includes(searchValue);

        let searchMatch = titleMatch || descriptionMatch;

        let priorityMatch =
            selectedPriority === "all" ||
            ticket.priority === selectedPriority;

        return searchMatch && priorityMatch;

    });


  

    ticketCount.textContent =
        "Showing " +
        visibleTickets.length +
        " of " +
        tickites.length +
        " tickets";


    

    let completedTickets = tickites.filter((ticket) => {

        return ticket.completed === true;

    });

    summary.textContent =
        completedTickets.length +
        " of " +
        tickites.length +
        " tickets completed";




    if (tickites.length === 0) {

        emptyState.textContent =
            "No tickets in this project. Create your first ticket!";

        emptyState.hidden = false;

        return;

    }


 

    if (visibleTickets.length === 0) {

        emptyState.textContent = "No matching tickets found";

        emptyState.hidden = false;

        return;

    }


    emptyState.hidden = true;

    visibleTickets.forEach((ticket) => {

        let ticketNode = createTicketNode(ticket);

        ticketList.appendChild(ticketNode);

    });

}




search.addEventListener("input", () => {

    renderTickets();

});



filter.addEventListener("change", () => {

    renderTickets();

});



loadData();

selectProject(null);