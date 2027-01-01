const STORE_KEY = "taskboard_store_v1";

const state = {
    projects: [],
    currentProjectId: null,
    nextProjectId: 1,
    nextTicketId: 1,
    editingTicketId: null,
    searchTerm: "",
    priorityFilter: "all"
};

const el = {
    projectList: document.querySelector("#project-list"),
    newProjectInput: document.querySelector("#new-project-input"),
    addProjectBtn: document.querySelector("#add-project-btn"),
    projectErr: document.querySelector("#project-err"),
    currentProjectTitle: document.querySelector("#current-project-title"),
    ticketCounter: document.querySelector("#ticket-counter"),
    doneCounter: document.querySelector("#done-counter"),
    renameBtn: document.querySelector("#rename-btn"),
    removeProjectBtn: document.querySelector("#remove-project-btn"),
    newTicketBtn: document.querySelector("#new-ticket-btn"),
    searchBox: document.querySelector("#search-box"),
    filterBtns: document.querySelectorAll(".filter-btn"),
    emptyMsg: document.querySelector("#empty-msg"),
    ticketGrid: document.querySelector("#ticket-grid"),
    ticketDialog: document.querySelector("#ticket-dialog"),
    dialogTitle: document.querySelector("#dialog-title"),
    dialogClose: document.querySelector("#dialog-close"),
    ticketForm: document.querySelector("#ticket-form"),
    titleField: document.querySelector("#t-title"),
    descField: document.querySelector("#t-desc"),
    ticketSubmitBtn: document.querySelector("#ticket-submit-btn"),
    errGeneral: document.querySelector("#err-general"),
    errTitle: document.querySelector("#err-title"),
    errDesc: document.querySelector("#err-desc"),
    errPriority: document.querySelector("#err-priority"),
    renameDialog: document.querySelector("#rename-dialog"),
    renameInput: document.querySelector("#rename-input"),
    renameErr: document.querySelector("#rename-err"),
    renameSave: document.querySelector("#rename-save"),
    renameCancel: document.querySelector("#rename-cancel"),
    renameClose: document.querySelector("#rename-close")
};

function getCurrentProject() {
    return state.projects.find((p) => p.id === state.currentProjectId) || null;
}

function setMsg(node, text) {
    if (text) {
        node.textContent = text;
        node.hidden = false;
    } else {
        node.textContent = "";
        node.hidden = true;
    }
}

function saveStore() {
    const payload = {
        projects: state.projects,
        nextProjectId: state.nextProjectId,
        nextTicketId: state.nextTicketId
    };
    localStorage.setItem(STORE_KEY, JSON.stringify(payload));
}

function loadStore() {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;

    try {
        const data = JSON.parse(raw);
        if (!data || !Array.isArray(data.projects)) return;

        let maxPid = 0;
        let maxTid = 0;

        state.projects = data.projects.map((p, idx) => {
            const pid = typeof p.id === "number" ? p.id : idx + 1;
            if (pid > maxPid) maxPid = pid;

            const rawTickets = Array.isArray(p.tickets) ? p.tickets : [];
            const tickets = rawTickets.map((t) => {
                if (typeof t.id === "number" && t.id > maxTid) maxTid = t.id;
                return {
                    id: t.id,
                    title: t.title,
                    description: t.description,
                    priority: t.priority,
                    completed: Boolean(t.completed)
                };
            });

            return {
                id: pid,
                name: p.name,
                tickets
            };
        });

        const storedNextPid = typeof data.nextProjectId === "number" ? data.nextProjectId : 1;
        const storedNextTid = typeof data.nextTicketId === "number" ? data.nextTicketId : 1;
        state.nextProjectId = Math.max(storedNextPid, maxPid + 1);
        state.nextTicketId = Math.max(storedNextTid, maxTid + 1);
    } catch {
        state.projects = [];
        state.nextProjectId = 1;
        state.nextTicketId = 1;
    }
}

function checkProjectName(raw, skipId) {
    const name = raw.trim();
    if (!name) return { ok: false, message: "Project name cannot be empty." };
    if (name.length < 3 || name.length > 30) {
        return { ok: false, message: "Project name must be 3 to 30 characters long." };
    }
    const exists = state.projects.some(
        (p) => p.id !== skipId && p.name.toLowerCase() === name.toLowerCase()
    );
    if (exists) return { ok: false, message: "A project with this name already exists." };
    return { ok: true, value: name };
}

function checkTicketFields(titleRaw, descRaw, priority) {
    const errs = {};
    if (!getCurrentProject()) errs.general = "Select a project before saving a ticket.";

    const title = titleRaw.trim();
    if (!title) {
        errs.title = "Title is required.";
    } else if (title.length < 3 || title.length > 60) {
        errs.title = "Title must be between 3 and 60 characters.";
    }

    const description = descRaw.trim();
    if (!description) {
        errs.description = "Description is required.";
    } else if (description.length < 5 || description.length > 300) {
        errs.description = "Description must be between 5 and 300 characters.";
    }

    if (!["high", "medium", "low"].includes(priority)) {
        errs.priority = "Priority must be High, Medium, or Low.";
    }

    return {
        ok: Object.keys(errs).length === 0,
        errs,
        title,
        description,
        priority
    };
}

function toggleWorkspaceControls(enabled) {
    el.renameBtn.disabled = !enabled;
    el.removeProjectBtn.disabled = !enabled;
    el.newTicketBtn.disabled = !enabled;
    el.searchBox.disabled = !enabled;
    el.filterBtns.forEach((btn) => {
        btn.disabled = !enabled;
    });
}

function syncFilterButtons() {
    el.filterBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.priority === state.priorityFilter);
    });
}

function renderProjects() {
    el.projectList.innerHTML = "";
    state.projects.forEach((project) => {
        const li = document.createElement("li");
        li.className = "project-item";
        if (project.id === state.currentProjectId) {
            li.classList.add("selected");
        }

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "project-item-btn";
        btn.dataset.projectId = project.id;
        btn.textContent = project.name;
        btn.setAttribute("aria-pressed", project.id === state.currentProjectId ? "true" : "false");

        li.appendChild(btn);
        el.projectList.appendChild(li);
    });
}

function buildTicketCard(ticket) {
    const card = document.createElement("article");
    card.className = "ticket-item priority-" + ticket.priority;
    if (ticket.completed) card.classList.add("is-done");
    card.dataset.ticketId = ticket.id;

    card.innerHTML = `
        <div class="ticket-top">
            <span class="ticket-code"></span>
            <div class="pill-group">
                <span class="pill pill-status"></span>
                <span class="pill pill-priority"></span>
            </div>
        </div>
        <h3 class="ticket-item-title"></h3>
        <p class="ticket-item-desc"></p>
        <div class="ticket-bottom">
            <label class="done-label">
                <input class="done-toggle" type="checkbox">
                <span class="done-text"></span>
            </label>
            <div class="card-btns">
                <button class="btn btn-outline btn-sm edit-btn" type="button">Edit</button>
                <button class="btn btn-danger btn-sm delete-btn" type="button">Delete</button>
            </div>
        </div>
    `;

    card.querySelector(".ticket-code").textContent = "Ticket #" + ticket.id;
    card.querySelector(".ticket-item-title").textContent = ticket.title;
    card.querySelector(".ticket-item-desc").textContent = ticket.description;
    card.querySelector(".pill-priority").textContent = ticket.priority;

    const statusPill = card.querySelector(".pill-status");
    statusPill.textContent = ticket.completed ? "Completed" : "Pending";
    statusPill.classList.add(ticket.completed ? "pill-completed" : "pill-pending");

    const checkbox = card.querySelector(".done-toggle");
    checkbox.checked = ticket.completed;
    card.querySelector(".done-text").textContent = ticket.completed ? "Completed" : "Mark done";

    return card;
}

function renderBoard() {
    el.ticketGrid.innerHTML = "";
    const project = getCurrentProject();

    if (!project) {
        el.currentProjectTitle.textContent = "Select a project";
        el.ticketCounter.textContent = "No active project";
        el.doneCounter.textContent = "";
        el.doneCounter.hidden = true;
        el.emptyMsg.textContent = "Create or select a project to view its tickets.";
        el.emptyMsg.hidden = false;
        toggleWorkspaceControls(false);
        return;
    }

    el.currentProjectTitle.textContent = project.name;
    toggleWorkspaceControls(true);

    const total = project.tickets.length;
    const completedCount = project.tickets.filter((t) => t.completed).length;
    el.doneCounter.textContent = completedCount + " of " + total + " tickets completed";
    el.doneCounter.hidden = false;

    const query = state.searchTerm.trim().toLowerCase();
    const visible = project.tickets.filter((t) => {
        const matchPriority = state.priorityFilter === "all" || t.priority === state.priorityFilter;
        const matchQuery =
            !query ||
            t.title.toLowerCase().includes(query) ||
            t.description.toLowerCase().includes(query);
        return matchPriority && matchQuery;
    });

    el.ticketCounter.textContent = "Showing " + visible.length + " of " + total + " tickets";

    if (total === 0) {
        el.emptyMsg.textContent = "No tickets in this project yet. Click + New Ticket to add one.";
        el.emptyMsg.hidden = false;
    } else if (visible.length === 0) {
        el.emptyMsg.textContent = query
            ? "No matching tickets found"
            : "No tickets match the selected priority filter.";
        el.emptyMsg.hidden = false;
    } else {
        el.emptyMsg.hidden = true;
        visible.forEach((t) => {
            el.ticketGrid.appendChild(buildTicketCard(t));
        });
    }
}

function addProject() {
    const check = checkProjectName(el.newProjectInput.value, null);
    if (!check.ok) {
        setMsg(el.projectErr, check.message);
        return;
    }

    setMsg(el.projectErr, "");
    const project = {
        id: state.nextProjectId++,
        name: check.value,
        tickets: []
    };
    state.projects.push(project);
    el.newProjectInput.value = "";
    saveStore();
    renderProjects();
}

function openProject(projectId) {
    state.currentProjectId = projectId;
    state.searchTerm = "";
    state.priorityFilter = "all";
    el.searchBox.value = "";
    syncFilterButtons();
    renderProjects();
    renderBoard();
}

function clearTicketErrors() {
    setMsg(el.errGeneral, "");
    setMsg(el.errTitle, "");
    setMsg(el.errDesc, "");
    setMsg(el.errPriority, "");
}

function resetTicketDialog() {
    state.editingTicketId = null;
    el.dialogTitle.textContent = "Create ticket";
    el.ticketSubmitBtn.textContent = "Create ticket";
    el.ticketForm.reset();
    clearTicketErrors();
}

function openTicketDialog(ticket) {
    if (!getCurrentProject()) return;
    resetTicketDialog();

    if (ticket) {
        state.editingTicketId = ticket.id;
        el.dialogTitle.textContent = "Edit ticket";
        el.ticketSubmitBtn.textContent = "Save changes";
        el.titleField.value = ticket.title;
        el.descField.value = ticket.description;
        const radio = el.ticketForm.querySelector("input[name='priority'][value='" + ticket.priority + "']");
        if (radio) radio.checked = true;
    }

    el.ticketDialog.hidden = false;
    el.titleField.focus();
}

function closeTicketDialog() {
    el.ticketDialog.hidden = true;
    resetTicketDialog();
    if (!el.newTicketBtn.disabled) {
        el.newTicketBtn.focus();
    }
}

function openRenameDialog() {
    const project = getCurrentProject();
    if (!project) return;
    setMsg(el.renameErr, "");
    el.renameInput.value = project.name;
    el.renameDialog.hidden = false;
    el.renameInput.focus();
}

function closeRenameDialog() {
    el.renameDialog.hidden = true;
    el.renameInput.value = "";
    setMsg(el.renameErr, "");
}

function saveProjectRename() {
    const project = getCurrentProject();
    if (!project) return;
    const check = checkProjectName(el.renameInput.value, project.id);
    if (!check.ok) {
        setMsg(el.renameErr, check.message);
        return;
    }
    project.name = check.value;
    saveStore();
    renderProjects();
    renderBoard();
    closeRenameDialog();
}

el.addProjectBtn.addEventListener("click", addProject);
el.newProjectInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        addProject();
    }
});

el.projectList.addEventListener("click", (e) => {
    const btn = e.target.closest(".project-item-btn");
    if (!btn) return;
    openProject(Number(btn.dataset.projectId));
});

el.newTicketBtn.addEventListener("click", () => openTicketDialog(null));
el.dialogClose.addEventListener("click", closeTicketDialog);

el.ticketForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTicketErrors();

    const selectedPriority = el.ticketForm.querySelector("input[name='priority']:checked");
    const priority = selectedPriority ? selectedPriority.value : "";
    const check = checkTicketFields(el.titleField.value, el.descField.value, priority);

    if (!check.ok) {
        setMsg(el.errGeneral, check.errs.general || "");
        setMsg(el.errTitle, check.errs.title || "");
        setMsg(el.errDesc, check.errs.description || "");
        setMsg(el.errPriority, check.errs.priority || "");
        return;
    }

    const project = getCurrentProject();
    if (state.editingTicketId !== null) {
        const existing = project.tickets.find((t) => t.id === state.editingTicketId);
        if (existing) {
            existing.title = check.title;
            existing.description = check.description;
            existing.priority = check.priority;
        }
    } else {
        project.tickets.push({
            id: state.nextTicketId++,
            title: check.title,
            description: check.description,
            priority: check.priority,
            completed: false
        });
    }

    saveStore();
    renderBoard();
    closeTicketDialog();
});

el.ticketGrid.addEventListener("click", (e) => {
    const card = e.target.closest(".ticket-item");
    if (!card) return;
    const project = getCurrentProject();
    if (!project) return;
    const tid = Number(card.dataset.ticketId);

    if (e.target.closest(".edit-btn")) {
        const ticket = project.tickets.find((t) => t.id === tid);
        if (ticket) openTicketDialog(ticket);
    } else if (e.target.closest(".delete-btn")) {
        if (!confirm("Delete this ticket?")) return;
        project.tickets = project.tickets.filter((t) => t.id !== tid);
        saveStore();
        renderBoard();
    }
});

el.ticketGrid.addEventListener("change", (e) => {
    if (!e.target.classList.contains("done-toggle")) return;
    const card = e.target.closest(".ticket-item");
    const project = getCurrentProject();
    if (!card || !project) return;

    const tid = Number(card.dataset.ticketId);
    const ticket = project.tickets.find((t) => t.id === tid);
    if (!ticket) return;

    ticket.completed = e.target.checked;
    saveStore();
    renderBoard();
});

el.searchBox.addEventListener("input", () => {
    state.searchTerm = el.searchBox.value;
    renderBoard();
});

el.filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.priorityFilter = btn.dataset.priority;
        syncFilterButtons();
        renderBoard();
    });
});

el.renameBtn.addEventListener("click", openRenameDialog);
el.renameSave.addEventListener("click", saveProjectRename);
el.renameCancel.addEventListener("click", closeRenameDialog);
el.renameClose.addEventListener("click", closeRenameDialog);
el.renameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        saveProjectRename();
    }
});

el.removeProjectBtn.addEventListener("click", () => {
    const project = getCurrentProject();
    if (!project) return;
    const ok = confirm('Delete "' + project.name + '"? All tickets inside this project will also be deleted.');
    if (!ok) return;

    state.projects = state.projects.filter((p) => p.id !== project.id);
    state.currentProjectId = null;
    state.searchTerm = "";
    state.priorityFilter = "all";
    el.searchBox.value = "";
    syncFilterButtons();
    saveStore();
    renderProjects();
    renderBoard();
});

document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!el.ticketDialog.hidden) {
        closeTicketDialog();
    } else if (!el.renameDialog.hidden) {
        closeRenameDialog();
    }
});

loadStore();
renderProjects();
renderBoard();
