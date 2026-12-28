const STORAGE_KEY = "taskly_tasks";
const LIST_KEYS = ["todo", "inprogress", "done"];

const PRIORITY_BADGE_MAP = {
    High: "badge theme-danger",
    Medium: "badge theme-warning",
    Low: "badge theme-success"
};

/*
 * Dummy starter tasks used ONLY on first visit (when localStorage has no
 * saved entry for STORAGE_KEY). Once the user adds, toggles, or deletes a
 * task, localStorage persists their changes across reloads and browser restarts.
 *
 * To remove dummy data completely and start with an empty board, replace the
 * items inside DEFAULT_TASKS with an empty array: const DEFAULT_TASKS = [];
 * (then clear "taskly_tasks" once in DevTools -> Application -> Local Storage).
 */
const DEFAULT_TASKS = [
    {
        id: "1",
        title: "Write the homepage copy",
        notes: "Draft the hero text and three feature blurbs.",
        priority: "High",
        dueDate: "2026-12-22",
        list: "todo",
        remind: false
    },
    {
        id: "2",
        title: "Pick a colour palette",
        notes: "Choose 1 brand colour and 2 neutrals.",
        priority: "Medium",
        dueDate: "2026-12-23",
        list: "todo",
        remind: false
    },
    {
        id: "3",
        title: "Collect logo files",
        notes: "Ask the client for SVG and PNG versions.",
        priority: "Low",
        dueDate: "2026-12-26",
        list: "todo",
        remind: false
    },
    {
        id: "4",
        title: "Build the navbar",
        notes: "Brand, three links and a button.",
        priority: "High",
        dueDate: "2026-12-20",
        list: "inprogress",
        remind: false
    },
    {
        id: "5",
        title: "Design the pricing cards",
        notes: "Three plans side by side.",
        priority: "Medium",
        dueDate: "2026-12-21",
        list: "inprogress",
        remind: false
    },
    {
        id: "6",
        title: "Set up the project folder",
        notes: "index.html, css and assets.",
        priority: "Low",
        dueDate: "2026-12-17",
        list: "done",
        remind: false
    },
    {
        id: "7",
        title: "Add Bootstrap from the CDN",
        notes: "CSS link in the head.",
        priority: "Low",
        dueDate: "2026-12-17",
        list: "done",
        remind: false
    },
    {
        id: "8",
        title: "Sketch the page on paper",
        notes: "One wireframe for desktop.",
        priority: "Medium",
        dueDate: "2026-12-16",
        list: "done",
        remind: false
    }
];

// ----- Persistence helpers -----

function saveTasks(taskList) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(taskList));
    } catch (error) {
        console.error("Could not save tasks to localStorage:", error);
    }
}

function loadTasks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        // Seed DEFAULT_TASKS only when the key has never been stored yet.
        // An empty saved list ("[]") stays empty on reload.
        if (raw === null) {
            const seeded = DEFAULT_TASKS.map((task) => ({ ...task }));
            saveTasks(seeded);
            return seeded;
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Could not read tasks from localStorage:", error);
        return [];
    }
}

// ----- Utility helpers -----

function generateTaskId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function formatDueDate(dueDateValue) {
    if (!dueDateValue) return "No due date";
    if (dueDateValue.startsWith("Due ")) return dueDateValue;

    const parsed = new Date(`${dueDateValue}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dueDateValue;

    const formatted = parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
    });
    return `Due ${formatted}`;
}

function getBadgeClass(priority) {
    return PRIORITY_BADGE_MAP[priority] || PRIORITY_BADGE_MAP.Medium;
}

function openDialog(dialogEl) {
    if (!dialogEl) return;
    if (!dialogEl.open && typeof dialogEl.showModal === "function") {
        dialogEl.showModal();
    }
}

function closeDialog(dialogEl) {
    if (!dialogEl) return;
    if (dialogEl.open && typeof dialogEl.close === "function") {
        dialogEl.close();
    }
}

// ----- Application state -----

let tasks = loadTasks();
let pendingDeleteId = null;

// ----- Cached DOM elements -----

const subtitle = document.getElementById("totalTasksText");

const statNumbers = {
    todo: document.getElementById("statToDo"),
    inprogress: document.getElementById("statInProgress"),
    done: document.getElementById("statDone")
};

const countPills = {
    todo: document.getElementById("countToDo"),
    inprogress: document.getElementById("countInProgress"),
    done: document.getElementById("countDone")
};

const columns = {
    todo: document.getElementById("todo"),
    inprogress: document.getElementById("inprogress"),
    done: document.getElementById("done")
};

const newTaskDialog = document.getElementById("newTaskDialog");
const newTaskForm = document.getElementById("newTaskForm");
const openNewTaskBtn = document.getElementById("openNewTaskBtn");
const taskTitleInput = document.getElementById("taskTitle");
const taskNotesInput = document.getElementById("taskNotes");
const taskListSelect = document.getElementById("taskList");
const taskDueDateInput = document.getElementById("taskDuedate");
const taskPriorityInput = document.getElementById("taskPriority");
const taskRemindCheckbox = document.getElementById("checkLabel");
const priorityButtons = document.querySelectorAll(".priority-btn");

const deleteConfirmDialog = document.getElementById("deleteConfirmDialog");
const deleteDialogText = document.getElementById("deleteDialogText");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const keepTaskBtn = document.getElementById("keepTaskBtn");

// ----- Rendering (safe DOM creation, prevents XSS) -----

function createTaskCard(task) {
    const isDone = task.list === "done";

    const article = document.createElement("article");
    article.className = isDone ? "card task-card task-done" : "card task-card";
    article.dataset.id = String(task.id);

    const cardBody = document.createElement("div");
    cardBody.className = "card-body";

    const topRow = document.createElement("div");
    topRow.className = "d-flex justify-content-between align-items-start gap-2";

    const titleHeading = document.createElement("h3");
    titleHeading.className = "card-title";

    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "card-title-btn";
    titleBtn.dataset.action = "toggle-done";
    titleBtn.dataset.id = String(task.id);
    titleBtn.title = isDone ? "Move back to To do" : "Mark as Done";
    titleBtn.textContent = task.title;
    titleHeading.appendChild(titleBtn);

    const badge = document.createElement("span");
    badge.className = getBadgeClass(task.priority);
    badge.textContent = task.priority || "Medium";

    topRow.append(titleHeading, badge);
    cardBody.appendChild(topRow);

    if (task.notes) {
        const desc = document.createElement("p");
        desc.className = "task-desc";
        desc.textContent = task.notes;
        cardBody.appendChild(desc);
    }

    const cardFooter = document.createElement("div");
    cardFooter.className = "card-footer d-flex justify-content-between align-items-center gap-2";

    const dueSpan = document.createElement("span");
    const dueLabel = formatDueDate(task.dueDate);
    dueSpan.textContent = task.remind ? `${dueLabel} • Reminder on` : dueLabel;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-outline theme-danger btn-delete";
    deleteBtn.dataset.action = "request-delete";
    deleteBtn.dataset.id = String(task.id);
    deleteBtn.textContent = "Delete";

    cardFooter.append(dueSpan, deleteBtn);
    article.append(cardBody, cardFooter);

    return article;
}

function renderTasks() {
    LIST_KEYS.forEach((listKey) => {
        const container = columns[listKey];
        if (!container) return;

        container.textContent = "";
        const filteredTasks = tasks.filter((task) => task.list === listKey);

        if (filteredTasks.length === 0) {
            const emptyState = document.createElement("div");
            emptyState.className = "empty-state";
            emptyState.textContent = "No tasks here yet.";
            container.appendChild(emptyState);
            return;
        }

        const fragment = document.createDocumentFragment();
        filteredTasks.forEach((task) => {
            fragment.appendChild(createTaskCard(task));
        });
        container.appendChild(fragment);
    });
}

function updateCounts() {
    let total = 0;

    LIST_KEYS.forEach((listKey) => {
        const count = tasks.filter((task) => task.list === listKey).length;
        total += count;

        if (statNumbers[listKey]) {
            statNumbers[listKey].textContent = String(count);
        }
        if (countPills[listKey]) {
            countPills[listKey].textContent = String(count);
            countPills[listKey].setAttribute(
                "aria-label",
                `${count} ${count === 1 ? "task" : "tasks"}`
            );
        }
    });

    if (subtitle) {
        subtitle.textContent = `${total} ${total === 1 ? "task" : "tasks"} across ${LIST_KEYS.length} lists`;
    }
}

function syncUI() {
    saveTasks(tasks);
    renderTasks();
    updateCounts();
}

// ----- CRUD actions -----

function addTask({ title, notes, list, dueDate, priority, remind }) {
    const safeList = LIST_KEYS.includes(list) ? list : "todo";
    const safePriority = PRIORITY_BADGE_MAP[priority] ? priority : "Medium";

    const newTask = {
        id: generateTaskId(),
        title: title.trim(),
        notes: (notes || "").trim(),
        priority: safePriority,
        dueDate: dueDate || "",
        list: safeList,
        remind: Boolean(remind)
    };

    tasks.push(newTask);
    syncUI();
    return newTask;
}

function deleteTaskById(taskId) {
    const targetId = String(taskId);
    const initialLength = tasks.length;
    tasks = tasks.filter((task) => String(task.id) !== targetId);

    if (tasks.length !== initialLength) {
        syncUI();
    }
}

function toggleTaskDone(taskId) {
    const task = tasks.find((item) => String(item.id) === String(taskId));
    if (!task) return;

    if (task.list === "done") {
        task.list = task.previousList && LIST_KEYS.includes(task.previousList) && task.previousList !== "done"
            ? task.previousList
            : "todo";
        delete task.previousList;
    } else {
        task.previousList = task.list;
        task.list = "done";
    }

    syncUI();
}

// ----- Form & Priority helpers -----

function setSelectedPriority(priorityValue) {
    const safePriority = PRIORITY_BADGE_MAP[priorityValue] ? priorityValue : "Medium";
    if (taskPriorityInput) {
        taskPriorityInput.value = safePriority;
    }

    priorityButtons.forEach((btn) => {
        const isSelected = btn.dataset.priority === safePriority;
        btn.classList.toggle("active", isSelected);
        btn.setAttribute("aria-pressed", String(isSelected));
    });
}

function resetNewTaskForm() {
    if (newTaskForm) {
        newTaskForm.reset();
    }
    if (taskTitleInput) {
        taskTitleInput.classList.remove("is-invalid");
    }
    setSelectedPriority("Medium");
}

// ----- Event listeners -----

// Priority buttons inside the New task dialog
priorityButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        setSelectedPriority(btn.dataset.priority);
    });
});

// Clear validation error as user types
if (taskTitleInput) {
    taskTitleInput.addEventListener("input", () => {
        if (taskTitleInput.value.trim()) {
            taskTitleInput.classList.remove("is-invalid");
        }
    });
}

// Reset form whenever the "+ New task" button opens the dialog
if (openNewTaskBtn) {
    openNewTaskBtn.addEventListener("click", () => {
        resetNewTaskForm();
    });
}

if (newTaskDialog) {
    newTaskDialog.addEventListener("close", () => {
        resetNewTaskForm();
    });
}

// Handle Add task form submit (works for both clicking button and pressing Enter)
if (newTaskForm) {
    newTaskForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const title = taskTitleInput ? taskTitleInput.value.trim() : "";
        if (!title) {
            if (taskTitleInput) {
                taskTitleInput.classList.add("is-invalid");
                taskTitleInput.focus();
            }
            return;
        }

        addTask({
            title,
            notes: taskNotesInput ? taskNotesInput.value : "",
            list: taskListSelect ? taskListSelect.value : "todo",
            dueDate: taskDueDateInput ? taskDueDateInput.value : "",
            priority: taskPriorityInput ? taskPriorityInput.value : "Medium",
            remind: taskRemindCheckbox ? taskRemindCheckbox.checked : false
        });

        resetNewTaskForm();
        closeDialog(newTaskDialog);
    });
}

// Event delegation on the board for Delete requests and Done toggling
const mainEl = document.querySelector("main");
if (mainEl) {
    mainEl.addEventListener("click", (event) => {
        const deleteBtn = event.target.closest('[data-action="request-delete"]');
        if (deleteBtn) {
            const taskId = deleteBtn.dataset.id;
            const task = tasks.find((item) => String(item.id) === String(taskId));
            if (!task) return;

            pendingDeleteId = task.id;
            if (deleteDialogText) {
                deleteDialogText.textContent = `"${task.title}" will be removed from the board.`;
            }
            openDialog(deleteConfirmDialog);
            return;
        }

        const toggleBtn = event.target.closest('[data-action="toggle-done"]');
        if (toggleBtn) {
            toggleTaskDone(toggleBtn.dataset.id);
        }
    });
}

// Confirm delete button inside modal
if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener("click", () => {
        if (pendingDeleteId !== null) {
            deleteTaskById(pendingDeleteId);
            pendingDeleteId = null;
        }
        closeDialog(deleteConfirmDialog);
    });
}

// Cancel / Keep it resets pendingDeleteId without touching the card
if (keepTaskBtn) {
    keepTaskBtn.addEventListener("click", () => {
        pendingDeleteId = null;
    });
}

if (deleteConfirmDialog) {
    deleteConfirmDialog.addEventListener("close", () => {
        pendingDeleteId = null;
    });
}

// Initial render
renderTasks();
updateCounts();
