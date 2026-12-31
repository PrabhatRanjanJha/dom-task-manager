(() => {
  "use strict";

  const STORAGE_KEY = "taskflow_app_data_v1";
  const VALID_PRIORITIES = new Set(["High", "Medium", "Low"]);

  // Central application state
  const state = {
    projects: [],
    activeProjectId: null,
    nextTicketId: 1,
    nextProjectId: 1,
    searchQuery: "",
    priorityFilter: "All",
    editingTicketId: null
  };

  // Cached DOM references
  const dom = {
    projectForm: document.getElementById("project-form"),
    projectNameInput: document.getElementById("project-name-input"),
    projectError: document.getElementById("project-error"),
    projectList: document.getElementById("project-list"),

    activeProjectTitle: document.getElementById("active-project-title"),
    completionSummary: document.getElementById("completion-summary"),
    renameProjectBtn: document.getElementById("rename-project-btn"),
    deleteProjectBtn: document.getElementById("delete-project-btn"),
    newTicketBtn: document.getElementById("new-ticket-btn"),

    searchInput: document.getElementById("ticket-search-input"),
    priorityFilter: document.getElementById("priority-filter-select"),
    ticketCount: document.getElementById("ticket-count"),
    ticketList: document.getElementById("ticket-list"),

    ticketModalBackdrop: document.getElementById("ticket-modal-backdrop"),
    ticketModalHeading: document.getElementById("ticket-modal-heading"),
    ticketModalClose: document.getElementById("ticket-modal-close"),
    ticketModalCancel: document.getElementById("ticket-modal-cancel"),
    ticketForm: document.getElementById("ticket-form"),
    ticketTitleInput: document.getElementById("ticket-title-input"),
    ticketDescInput: document.getElementById("ticket-desc-input"),
    ticketPrioritySelect: document.getElementById("ticket-priority-select"),
    ticketSubmitBtn: document.getElementById("ticket-submit-btn"),
    ticketTitleError: document.getElementById("ticket-title-error"),
    ticketDescError: document.getElementById("ticket-desc-error"),
    ticketPriorityError: document.getElementById("ticket-priority-error"),
    ticketGeneralError: document.getElementById("ticket-general-error"),

    renameModalBackdrop: document.getElementById("rename-modal-backdrop"),
    renameModalClose: document.getElementById("rename-modal-close"),
    renameModalCancel: document.getElementById("rename-modal-cancel"),
    renameForm: document.getElementById("rename-form"),
    renameProjectInput: document.getElementById("rename-project-input"),
    renameProjectError: document.getElementById("rename-project-error")
  };

  /* ========================================================================
     Helpers & Persistence (Task 10)
     ======================================================================== */

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showError(el, message) {
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.classList.remove("hidden");
    } else {
      el.textContent = "";
      el.classList.add("hidden");
    }
  }

  function getActiveProject() {
    return state.projects.find((p) => p.id === state.activeProjectId) || null;
  }

  function saveState() {
    try {
      const payload = {
        projects: state.projects,
        nextTicketId: state.nextTicketId,
        nextProjectId: state.nextProjectId
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error("Failed to save to LocalStorage:", err);
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.projects)) return;

      let maxTicketId = 0;
      let maxProjectId = 0;

      state.projects = parsed.projects.map((proj) => {
        const pid = Number(proj.id) || ++maxProjectId;
        if (pid > maxProjectId) maxProjectId = pid;

        const tickets = Array.isArray(proj.tickets)
          ? proj.tickets.map((t) => {
              const tid = Number(t.id) || ++maxTicketId;
              if (tid > maxTicketId) maxTicketId = tid;
              return {
                id: tid,
                title: String(t.title || ""),
                description: String(t.description || ""),
                priority: VALID_PRIORITIES.has(t.priority) ? t.priority : "Medium",
                status: t.status === "Completed" ? "Completed" : "Pending"
              };
            })
          : [];

        return { id: pid, name: String(proj.name || "Untitled"), tickets };
      });

      state.nextTicketId = Math.max(Number(parsed.nextTicketId) || 1, maxTicketId + 1);
      state.nextProjectId = Math.max(Number(parsed.nextProjectId) || 1, maxProjectId + 1);
    } catch (err) {
      console.warn("Corrupted LocalStorage data detected; starting fresh.", err);
      state.projects = [];
    }
  }

  /* ========================================================================
     Shared Validation (Tasks 1, 2, 3, 8)
     ======================================================================== */

  function validateProjectName(rawName, excludeProjectId = null) {
    const trimmed = rawName.trim();
    if (!trimmed) {
      return { valid: false, error: "Project name cannot be empty or only spaces." };
    }
    if (trimmed.length < 3 || trimmed.length > 30) {
      return { valid: false, error: "Project name must be between 3 and 30 characters." };
    }
    const lower = trimmed.toLowerCase();
    const isDuplicate = state.projects.some(
      (p) => p.id !== excludeProjectId && p.name.trim().toLowerCase() === lower
    );
    if (isDuplicate) {
      return { valid: false, error: "A project with this name already exists." };
    }
    return { valid: true, value: trimmed };
  }

  function validateTicketInput({ title, description, priority }) {
    const errors = { title: "", description: "", priority: "", general: "" };
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();

    if (!getActiveProject()) {
      errors.general = "Please select a project before saving a ticket.";
    }
    if (!cleanTitle) {
      errors.title = "Title cannot be empty or only spaces.";
    } else if (cleanTitle.length < 3 || cleanTitle.length > 60) {
      errors.title = "Title must be between 3 and 60 characters.";
    }

    if (!cleanDesc) {
      errors.description = "Description cannot be empty or only spaces.";
    } else if (cleanDesc.length < 5 || cleanDesc.length > 300) {
      errors.description = "Description must be between 5 and 300 characters.";
    }

    if (!VALID_PRIORITIES.has(priority)) {
      errors.priority = "Priority must be High, Medium, or Low.";
    }

    const valid = !errors.general && !errors.title && !errors.description && !errors.priority;
    return {
      valid,
      errors,
      values: { title: cleanTitle, description: cleanDesc, priority }
    };
  }

  /* ========================================================================
     Rendering (Tasks 4, 5, 6, 7, 8, 9)
     ======================================================================== */

  function renderSidebar() {
    if (state.projects.length === 0) {
      dom.projectList.innerHTML =
        '<li class="summary-text" style="padding:0.4rem 0.2rem;">No projects yet. Create one above.</li>';
      return;
    }

    dom.projectList.innerHTML = state.projects
      .map(
        (proj) => `
        <li>
          <button
            type="button"
            class="project-item ${proj.id === state.activeProjectId ? "active" : ""}"
            data-action="select-project"
            data-id="${proj.id}"
          >
            <span>${escapeHtml(proj.name)}</span>
            <span class="project-count-pill">${proj.tickets.length}</span>
          </button>
        </li>`
      )
      .join("");
  }

  function renderWorkspace() {
    const project = getActiveProject();
    const hasProject = Boolean(project);

    dom.renameProjectBtn.disabled = !hasProject;
    dom.deleteProjectBtn.disabled = !hasProject;
    dom.newTicketBtn.disabled = !hasProject;
    dom.searchInput.disabled = !hasProject;
    dom.priorityFilter.disabled = !hasProject;

    if (!hasProject) {
      dom.activeProjectTitle.textContent = "No Project Selected";
      dom.completionSummary.textContent = "Select or create a project to manage tickets.";
      dom.ticketCount.textContent = "Showing 0 of 0 tickets";
      dom.ticketList.innerHTML =
        '<div class="empty-state">Select a project from the sidebar or create a new one to get started.</div>';
      return;
    }

    dom.activeProjectTitle.textContent = project.name;

    // Task 7: Completion summary uses ALL tickets in project regardless of filter
    const total = project.tickets.length;
    const completedCount = project.tickets.filter((t) => t.status === "Completed").length;
    dom.completionSummary.textContent = `${completedCount} of ${total} tickets completed`;

    // Tasks 5 & 6: Combined Search + Priority Filter without mutating stored tickets
    const query = state.searchQuery.trim().toLowerCase();
    const priority = state.priorityFilter;

    const visibleTickets = project.tickets.filter((t) => {
      const matchesPriority = priority === "All" || t.priority === priority;
      const matchesSearch =
        !query ||
        t.title.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query);
      return matchesPriority && matchesSearch;
    });

    dom.ticketCount.textContent = `Showing ${visibleTickets.length} of ${total} tickets`;

    if (total === 0) {
      dom.ticketList.innerHTML =
        '<div class="empty-state">No tickets in this project yet. Click <strong>+ New Ticket</strong> to create one.</div>';
      return;
    }

    if (visibleTickets.length === 0) {
      const emptyMsg = query
        ? "No matching tickets found"
        : `No ${priority} priority tickets found in this project.`;
      dom.ticketList.innerHTML = `<div class="empty-state">${escapeHtml(emptyMsg)}</div>`;
      return;
    }

    dom.ticketList.innerHTML = visibleTickets
      .map((ticket) => {
        const isCompleted = ticket.status === "Completed";
        return `
          <article class="ticket-card priority-${ticket.priority} ${isCompleted ? "completed" : ""}">
            <div>
              <div class="ticket-top">
                <h3 class="ticket-title">${escapeHtml(ticket.title)}</h3>
                <span class="summary-text">#${ticket.id}</span>
              </div>
              <p class="ticket-desc">${escapeHtml(ticket.description)}</p>
            </div>

            <div class="ticket-badges">
              <span class="badge badge-${ticket.priority}">${ticket.priority}</span>
              <span class="badge badge-status-${ticket.status}">${ticket.status}</span>
            </div>

            <div class="ticket-footer">
              <label class="ticket-status-toggle">
                <input
                  type="checkbox"
                  data-action="toggle-ticket-status"
                  data-id="${ticket.id}"
                  ${isCompleted ? "checked" : ""}
                />
                <span>${isCompleted ? "Completed" : "Mark Completed"}</span>
              </label>

              <div class="ticket-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit-ticket" data-id="${ticket.id}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete-ticket" data-id="${ticket.id}">Delete</button>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function renderAll() {
    renderSidebar();
    renderWorkspace();
  }

  /* ========================================================================
     Modal Management (Tasks 2, 3, 8)
     ======================================================================== */

  function clearTicketErrors() {
    showError(dom.ticketTitleError, "");
    showError(dom.ticketDescError, "");
    showError(dom.ticketPriorityError, "");
    showError(dom.ticketGeneralError, "");
  }

  function openTicketModal(ticket = null) {
    clearTicketErrors();
    if (ticket) {
      state.editingTicketId = ticket.id;
      dom.ticketModalHeading.textContent = "Edit ticket";
      dom.ticketSubmitBtn.textContent = "Save changes";
      dom.ticketTitleInput.value = ticket.title;
      dom.ticketDescInput.value = ticket.description;
      dom.ticketPrioritySelect.value = ticket.priority;
    } else {
      state.editingTicketId = null;
      dom.ticketModalHeading.textContent = "Create ticket";
      dom.ticketSubmitBtn.textContent = "Create ticket";
      dom.ticketForm.reset();
      dom.ticketPrioritySelect.value = "Medium";
    }
    dom.ticketModalBackdrop.classList.remove("hidden");
    dom.ticketTitleInput.focus();
  }

  function closeTicketModal() {
    dom.ticketModalBackdrop.classList.add("hidden");
    state.editingTicketId = null;
    dom.ticketForm.reset();
    dom.ticketModalHeading.textContent = "Create ticket";
    dom.ticketSubmitBtn.textContent = "Create ticket";
    clearTicketErrors();
  }

  function openRenameModal() {
    const project = getActiveProject();
    if (!project) return;
    showError(dom.renameProjectError, "");
    dom.renameProjectInput.value = project.name;
    dom.renameModalBackdrop.classList.remove("hidden");
    dom.renameProjectInput.focus();
  }

  function closeRenameModal() {
    dom.renameModalBackdrop.classList.add("hidden");
    showError(dom.renameProjectError, "");
  }

  /* ========================================================================
     Event Listeners
     ======================================================================== */

  function selectProject(projectId) {
    state.activeProjectId = projectId;
    state.searchQuery = "";
    state.priorityFilter = "All";
    dom.searchInput.value = "";
    dom.priorityFilter.value = "All";
    renderAll();
  }

  function bindEvents() {
    // Task 1: Create project
    dom.projectForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const check = validateProjectName(dom.projectNameInput.value);
      if (!check.valid) {
        showError(dom.projectError, check.error);
        return;
      }

      const newProject = {
        id: state.nextProjectId++,
        name: check.value,
        tickets: []
      };
      state.projects.push(newProject);
      dom.projectNameInput.value = "";
      showError(dom.projectError, "");
      saveState();
      selectProject(newProject.id);
    });

    // Sidebar project selection (event delegation)
    dom.projectList.addEventListener("click", (e) => {
      const btn = e.target.closest('[data-action="select-project"]');
      if (!btn) return;
      selectProject(Number(btn.dataset.id));
    });

    // Workspace header actions
    dom.newTicketBtn.addEventListener("click", () => {
      if (!getActiveProject()) return;
      openTicketModal(null);
    });

    dom.renameProjectBtn.addEventListener("click", openRenameModal);

    // Task 9: Delete project
    dom.deleteProjectBtn.addEventListener("click", () => {
      const project = getActiveProject();
      if (!project) return;
      const confirmed = window.confirm(
        `Delete project "${project.name}"? All ${project.tickets.length} ticket(s) inside this project will also be permanently deleted.`
      );
      if (!confirmed) return;

      state.projects = state.projects.filter((p) => p.id !== project.id);
      state.activeProjectId = null;
      state.searchQuery = "";
      state.priorityFilter = "All";
      dom.searchInput.value = "";
      dom.priorityFilter.value = "All";
      saveState();
      renderAll();
    });

    // Tasks 5 & 6: Live search & priority filter
    dom.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderWorkspace();
    });

    dom.priorityFilter.addEventListener("change", (e) => {
      state.priorityFilter = e.target.value;
      renderWorkspace();
    });

    // Ticket list delegation (Edit, Delete, Toggle Completed/Pending)
    dom.ticketList.addEventListener("click", (e) => {
      const project = getActiveProject();
      if (!project) return;

      const editBtn = e.target.closest('[data-action="edit-ticket"]');
      if (editBtn) {
        const ticket = project.tickets.find((t) => t.id === Number(editBtn.dataset.id));
        if (ticket) openTicketModal(ticket);
        return;
      }

      const deleteBtn = e.target.closest('[data-action="delete-ticket"]');
      if (deleteBtn) {
        const ticketId = Number(deleteBtn.dataset.id);
        const ticket = project.tickets.find((t) => t.id === ticketId);
        if (!ticket) return;
        if (!window.confirm(`Delete ticket "${ticket.title}"?`)) return;

        project.tickets = project.tickets.filter((t) => t.id !== ticketId);
        saveState();
        renderAll();
      }
    });

    dom.ticketList.addEventListener("change", (e) => {
      const checkbox = e.target.closest('[data-action="toggle-ticket-status"]');
      if (!checkbox) return;
      const project = getActiveProject();
      if (!project) return;
      const ticket = project.tickets.find((t) => t.id === Number(checkbox.dataset.id));
      if (!ticket) return;

      ticket.status = checkbox.checked ? "Completed" : "Pending";
      saveState();
      renderWorkspace();
    });

    // Tasks 2 & 3: Create / Edit ticket form submission
    dom.ticketForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const result = validateTicketInput({
        title: dom.ticketTitleInput.value,
        description: dom.ticketDescInput.value,
        priority: dom.ticketPrioritySelect.value
      });

      showError(dom.ticketTitleError, result.errors.title);
      showError(dom.ticketDescError, result.errors.description);
      showError(dom.ticketPriorityError, result.errors.priority);
      showError(dom.ticketGeneralError, result.errors.general);

      if (!result.valid) return;

      const project = getActiveProject();
      if (state.editingTicketId !== null) {
        const target = project.tickets.find((t) => t.id === state.editingTicketId);
        if (target) {
          target.title = result.values.title;
          target.description = result.values.description;
          target.priority = result.values.priority;
        }
      } else {
        project.tickets.push({
          id: state.nextTicketId++,
          title: result.values.title,
          description: result.values.description,
          priority: result.values.priority,
          status: "Pending"
        });
      }

      saveState();
      closeTicketModal();
      renderAll();
    });

    // Task 8: Rename project form submission
    dom.renameForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const project = getActiveProject();
      if (!project) return;
      const check = validateProjectName(dom.renameProjectInput.value, project.id);
      if (!check.valid) {
        showError(dom.renameProjectError, check.error);
        return;
      }
      project.name = check.value;
      saveState();
      closeRenameModal();
      renderAll();
    });

    // Modal close / cancel / Escape handling
    dom.ticketModalClose.addEventListener("click", closeTicketModal);
    dom.ticketModalCancel.addEventListener("click", closeTicketModal);
    dom.ticketModalBackdrop.addEventListener("click", (e) => {
      if (e.target === dom.ticketModalBackdrop) closeTicketModal();
    });

    dom.renameModalClose.addEventListener("click", closeRenameModal);
    dom.renameModalCancel.addEventListener("click", closeRenameModal);
    dom.renameModalBackdrop.addEventListener("click", (e) => {
      if (e.target === dom.renameModalBackdrop) closeRenameModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!dom.ticketModalBackdrop.classList.contains("hidden")) closeTicketModal();
      if (!dom.renameModalBackdrop.classList.contains("hidden")) closeRenameModal();
    });
  }

  // Initialize app
  loadState();
  bindEvents();
  renderAll();
})();
