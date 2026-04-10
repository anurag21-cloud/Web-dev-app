// FocusFlow – Smart To-Do App
// All main logic: tasks, filters, stats, localStorage

const STORAGE_KEY = "focusflow_tasks_v1";

let tasks = [];
let currentFilter = "all";
let editingTaskId = null;

document.addEventListener("DOMContentLoaded", () => {
  cacheDOM();
  attachEvents();
  loadFromStorage();
  updateTodayLabel();
  render();
});

let dom = {};

function cacheDOM() {
  dom.form = document.getElementById("task-form");
  dom.title = document.getElementById("title");
  dom.description = document.getElementById("description");
  dom.priority = document.getElementById("priority");
  dom.due = document.getElementById("due");

  dom.submitBtn = document.getElementById("submit-btn");
  dom.submitLabel = document.getElementById("submit-label");
  dom.cancelEditBtn = document.getElementById("cancel-edit-btn");
  dom.formMode = document.getElementById("form-mode");

  dom.pendingList = document.getElementById("pending-list");
  dom.completedList = document.getElementById("completed-list");
  dom.pendingEmpty = document.getElementById("pending-empty");
  dom.completedEmpty = document.getElementById("completed-empty");

  dom.statTotal = document.getElementById("stat-total");
  dom.statPending = document.getElementById("stat-pending");
  dom.statCompleted = document.getElementById("stat-completed");
  dom.progressBar = document.getElementById("progress-bar");
  dom.pendingBadge = document.getElementById("pending-count-badge");
  dom.completedBadge = document.getElementById("completed-count-badge");
  dom.sectionCounter = document.getElementById("section-counter");

  dom.filterButtons = document.querySelectorAll(".filter-btn");
  dom.todayLabel = document.getElementById("today-label");
}

function attachEvents() {
  dom.form.addEventListener("submit", handleSubmit);
  dom.cancelEditBtn.addEventListener("click", resetForm);

  dom.filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      dom.filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      render();
    });
  });
}

function handleSubmit(e) {
  e.preventDefault();

  const title = dom.title.value.trim();
  const description = dom.description.value.trim();
  const priority = dom.priority.value;
  const dueRaw = dom.due.value;

  if (!title) return;

  if (editingTaskId) {
    tasks = tasks.map((task) =>
      task.id === editingTaskId
        ? {
            ...task,
            title,
            description,
            priority,
            dueAt: dueRaw || null,
          }
        : task
    );
  } else {
    const now = new Date().toISOString();
    const newTask = {
      id: Date.now().toString(),
      title,
      description,
      priority,
      status: "pending", // pending | completed
      createdAt: now,
      completedAt: null,
      dueAt: dueRaw || null,
    };
    tasks.unshift(newTask); // newest first
  }

  saveToStorage();
  render();
  resetForm();
}

function resetForm() {
  dom.form.reset();
  dom.priority.value = "medium";
  dom.due.value = "";
  editingTaskId = null;
  dom.submitLabel.textContent = "Add Task";
  dom.submitBtn.querySelector(".icon").textContent = "+";
  dom.formMode.textContent = "Adding new task";
  dom.formMode.classList.remove("editing");
  dom.cancelEditBtn.classList.add("hidden");
}

// Actions
function markComplete(id) {
  const now = new Date().toISOString();
  tasks = tasks.map((task) =>
    task.id === id
      ? { ...task, status: "completed", completedAt: now }
      : task
  );
  saveToStorage();
  render();
}

function markPending(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, status: "pending", completedAt: null } : task
  );
  saveToStorage();
  render();
}

function deleteTask(id) {
  if (!confirm("Delete this task permanently?")) return;
  tasks = tasks.filter((task) => task.id !== id);
  saveToStorage();
  render();
  if (editingTaskId === id) {
    resetForm();
  }
}

function editTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  editingTaskId = id;
  dom.title.value = task.title;
  dom.description.value = task.description || "";
  dom.priority.value = task.priority;
  dom.due.value = task.dueAt || "";

  dom.submitLabel.textContent = "Update Task";
  dom.submitBtn.querySelector(".icon").textContent = "✎";
  dom.formMode.textContent = "Editing existing task";
  dom.formMode.classList.add("editing");
  dom.cancelEditBtn.classList.remove("hidden");

  dom.title.focus();
}

// STORAGE
function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        tasks = parsed;
      }
    }
  } catch (err) {
    console.error("Failed to parse stored tasks", err);
  }
}

// FILTERING
function getFilteredTasks() {
  const todayDateStr = new Date().toISOString().slice(0, 10);

  return tasks.filter((task) => {
    if (currentFilter === "today") {
      // same day as createdAt
      const createdDay = (task.createdAt || "").slice(0, 10);
      return createdDay === todayDateStr;
    }
    if (currentFilter === "high") {
      return task.priority === "high";
    }
    return true; // all
  });
}

// RENDER
function render() {
  const filtered = getFilteredTasks();

  const pendingTasks = filtered.filter((t) => t.status === "pending");
  const completedTasks = filtered.filter((t) => t.status === "completed");

  // Clear lists
  dom.pendingList.innerHTML = "";
  dom.completedList.innerHTML = "";

  // Render pending
  if (pendingTasks.length === 0) {
    dom.pendingEmpty.style.display = "block";
  } else {
    dom.pendingEmpty.style.display = "none";
    pendingTasks.forEach((task) => {
      const card = createTaskCard(task, "pending");
      dom.pendingList.appendChild(card);
    });
  }

  // Render completed
  if (completedTasks.length === 0) {
    dom.completedEmpty.style.display = "block";
  } else {
    dom.completedEmpty.style.display = "none";
    completedTasks.forEach((task) => {
      const card = createTaskCard(task, "completed");
      dom.completedList.appendChild(card);
    });
  }

  // Stats
  const total = tasks.length;
  const pendingCount = tasks.filter((t) => t.status === "pending").length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;

  dom.statTotal.textContent = total;
  dom.statPending.textContent = pendingCount;
  dom.statCompleted.textContent = completedCount;

  dom.pendingBadge.textContent = pendingCount;
  dom.completedBadge.textContent = completedCount;

  dom.sectionCounter.textContent = `${total} task${total === 1 ? "" : "s"} logged`;

  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
  dom.progressBar.style.width = `${percent}%`;
}

// CREATE CARD
function createTaskCard(task, columnType) {
  const li = document.createElement("li");
  li.className = "task-card";

  const main = document.createElement("div");
  main.className = "task-main";

  const titleRow = document.createElement("div");
  titleRow.className = "task-title-row";

  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = task.title;

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `task-badge priority-${task.priority}`;
  priorityBadge.textContent =
    task.priority === "low"
      ? "Low"
      : task.priority === "medium"
      ? "Medium"
      : "High";

  titleRow.appendChild(title);
  titleRow.appendChild(priorityBadge);

  const desc = document.createElement("p");
  desc.className = "task-desc";
  desc.textContent = task.description || "No extra details.";

  const meta = document.createElement("div");
  meta.className = "task-meta";

  if (task.createdAt) {
    const createdPill = document.createElement("span");
    createdPill.className = "meta-pill";
    createdPill.innerHTML = `<span class="meta-dot created"></span><span>Added: ${formatDateTime(
      task.createdAt
    )}</span>`;
    meta.appendChild(createdPill);
  }

  if (task.completedAt) {
    const completedPill = document.createElement("span");
    completedPill.className = "meta-pill";
    completedPill.innerHTML = `<span class="meta-dot completed"></span><span>Done: ${formatDateTime(
      task.completedAt
    )}</span>`;
    meta.appendChild(completedPill);
  }

  if (task.dueAt) {
    const duePill = document.createElement("span");
    duePill.className = "meta-pill";
    duePill.innerHTML = `<span class="meta-dot due"></span><span>Due: ${formatDateTime(
      task.dueAt
    )}</span>`;
    meta.appendChild(duePill);
  }

  main.appendChild(titleRow);
  main.appendChild(desc);
  main.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const topActions = document.createElement("div");
  topActions.className = "task-actions-top";

  const editBtn = document.createElement("button");
  editBtn.className = "action-btn edit";
  editBtn.innerHTML = "✎ Edit";
  editBtn.addEventListener("click", () => editTask(task.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "action-btn delete";
  deleteBtn.innerHTML = "🗑 Delete";
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  topActions.appendChild(editBtn);
  topActions.appendChild(deleteBtn);

  const bottomChip = document.createElement("div");
  bottomChip.className = "task-actions-bottom";

  const statusChip = document.createElement("span");
  statusChip.className = "task-status-chip";
  statusChip.textContent =
    columnType === "pending" ? "In progress" : "Completed";

  const toggleBtn = document.createElement("button");
  if (columnType === "pending") {
    toggleBtn.className = "action-btn complete";
    toggleBtn.textContent = "✔ Mark complete";
    toggleBtn.addEventListener("click", () => markComplete(task.id));
  } else {
    toggleBtn.className = "action-btn undo";
    toggleBtn.textContent = "↺ Mark pending";
    toggleBtn.addEventListener("click", () => markPending(task.id));
  }

  bottomChip.appendChild(statusChip);
  bottomChip.appendChild(toggleBtn);

  actions.appendChild(topActions);
  actions.appendChild(bottomChip);

  li.appendChild(main);
  li.appendChild(actions);

  return li;
}

// UTILITIES
function formatDateTime(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "Invalid date";

  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function updateTodayLabel() {
  const now = new Date();
  dom.todayLabel.textContent = now.toLocaleDateString(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}
