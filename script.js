

// LocalStorage Data
let tasks = JSON.parse(localStorage.getItem("smartTasks")) || [];
let goals = JSON.parse(localStorage.getItem("smartGoals")) || [];
let notes = JSON.parse(localStorage.getItem("smartNotes")) || [];

let productivityChart = null;
let analyticsChart = null;

// Save data
function saveData() {
    localStorage.setItem("smartTasks", JSON.stringify(tasks));
    localStorage.setItem("smartGoals", JSON.stringify(goals));
    localStorage.setItem("smartNotes", JSON.stringify(notes));
}

// Safe HTML text
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Date and greeting
function initializeApp() {
    const hour = new Date().getHours();

    let greeting = "Good Morning!";

    if (hour >= 12 && hour < 17) greeting = "Good Afternoon!";
    if (hour >= 17) greeting = "Good Evening!";

    document.getElementById("welcome").textContent = greeting;

    document.getElementById("todayDate").textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    renderAll();
    loadTheme();
}

// =====================================
// TASK MANAGEMENT
// =====================================

function showTaskForm(id = null) {
    const modal = document.getElementById("taskModal");
    const form = document.getElementById("taskForm");

    form.reset();

    document.getElementById("taskId").value = "";

    if (id !== null) {
        const task = tasks.find(item => item.id === id);

        if (!task) return;

        document.getElementById("taskId").value = task.id;
        document.getElementById("taskTitle").value = task.title;
        document.getElementById("taskDescription").value = task.description;
        document.getElementById("taskPriority").value = task.priority;
        document.getElementById("taskDate").value = task.date;

        document.getElementById("modalTitle").textContent = "Edit Task";
    } else {
        document.getElementById("modalTitle").textContent = "Add New Task";
    }

    modal.classList.add("show");
}

function closeTaskForm() {
    document.getElementById("taskModal").classList.remove("show");
}

document.getElementById("taskForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const id = document.getElementById("taskId").value;

    const taskData = {
        title: document.getElementById("taskTitle").value.trim(),
        description: document.getElementById("taskDescription").value.trim(),
        priority: document.getElementById("taskPriority").value,
        date: document.getElementById("taskDate").value
    };

    if (!taskData.title) return;

    if (id) {
        const index = tasks.findIndex(task => task.id === Number(id));

        if (index !== -1) {
            tasks[index] = {
                ...tasks[index],
                ...taskData
            };
        }
    } else {
        tasks.push({
            id: Date.now(),
            ...taskData,
            completed: false,
            createdAt: new Date().toISOString()
        });
    }

    saveData();
    closeTaskForm();
    renderAll();
});

// Delete Task
function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    tasks = tasks.filter(task => task.id !== id);

    saveData();
    renderAll();
}

// Complete Task
function toggleTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) return;

    task.completed = !task.completed;

    saveData();
    renderAll();
}

// Render Tasks
function renderTasks() {
    const container = document.getElementById("taskList");
    const recent = document.getElementById("recentTasks");

    const search = document.getElementById("searchTask").value.toLowerCase();
    const status = document.getElementById("filterStatus").value;
    const priority = document.getElementById("filterPriority").value;

    const filtered = tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            task.description.toLowerCase().includes(search);

        const matchesStatus =
            status === "all" ||
            (status === "completed" && task.completed) ||
            (status === "pending" && !task.completed);

        const matchesPriority =
            priority === "all" || task.priority === priority;

        return matchesSearch && matchesStatus && matchesPriority;
    });

    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty">No tasks found. Add a new task!</div>';
    } else {
        container.innerHTML = filtered.map(task => `
            <div class="task-item ${task.completed ? "done" : ""}">
                <input type="checkbox" class="task-check"
                    ${task.completed ? "checked" : ""}
                    onchange="toggleTask(${task.id})">

                <div class="task-info">
                    <h4>${escapeHTML(task.title)}</h4>
                    <p>${escapeHTML(task.description || "No description")}
                    ${task.date ? " | Due: " + escapeHTML(task.date) : ""}</p>
                </div>

                <span class="priority ${task.priority}">
                    ${task.priority}
                </span>

                <div class="actions">
                    <button class="icon-btn"
                        onclick="showTaskForm(${task.id})">✎</button>

                    <button class="icon-btn delete-btn"
                        onclick="deleteTask(${task.id})">✕</button>
                </div>
            </div>
        `).join("");
    }

    const recentTasks = [...tasks].slice(-5).reverse();

    recent.innerHTML = recentTasks.length
        ? recentTasks.map(task => `
            <div class="task-item ${task.completed ? "done" : ""}">
                <div class="task-info">
                    <h4>${escapeHTML(task.title)}</h4>
                    <p>${task.completed ? "Completed" : "Pending"}</p>
                </div>
                <span class="priority ${task.priority}">
                    ${task.priority}
                </span>
            </div>
        `).join("")
        : '<div class="empty">Your recent tasks will appear here.</div>';
}

// Search and Filters
document.getElementById("searchTask").addEventListener("input", renderTasks);

document.getElementById("filterStatus").addEventListener("change", renderTasks);

document.getElementById("filterPriority").addEventListener("change", renderTasks);

// =====================================
// DASHBOARD STATISTICS
// =====================================

function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;

    const percentage = total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("productivity").textContent = percentage + "%";

    document.getElementById("analyticsSummary").textContent =
        `${completed} completed out of ${total} total tasks. Your completion rate is ${percentage}%.`;
}

// =====================================
// PRODUCTIVITY CHART
// =====================================

function updateCharts() {
    const completed = tasks.filter(task => task.completed).length;
    const pending = tasks.length - completed;

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: {
                position: "bottom"
            }
        }
    };

    const colors = ["#6655e8", "#e9e8f2"];

    if (productivityChart) {
        productivityChart.destroy();
    }

    productivityChart = new Chart(
        document.getElementById("productivityChart"),
        {
            type: "doughnut",
            data: {
                labels: ["Completed", "Pending"],
                datasets: [{
                    data: [completed, pending],
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: chartOptions
        }
    );

    if (analyticsChart) {
        analyticsChart.destroy();
    }

    analyticsChart = new Chart(
        document.getElementById("analyticsChart"),
        {
            type: "bar",
            data: {
                labels: ["Completed", "Pending"],
                datasets: [{
                    label: "Number of Tasks",
                    data: [completed, pending],
                    backgroundColor: colors,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                }
            }
        }
    );
}

// =====================================
// GOALS MANAGEMENT
// =====================================

document.getElementById("goalForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const input = document.getElementById("goalInput");
    const title = input.value.trim();

    if (!title) return;

    goals.push({
        id: Date.now(),
        title: title,
        completed: false
    });

    input.value = "";

    saveData();
    renderGoals();
});

function toggleGoal(id) {
    const goal = goals.find(item => item.id === id);

    if (!goal) return;

    goal.completed = !goal.completed;

    saveData();
    renderGoals();
}

function deleteGoal(id) {
    goals = goals.filter(goal => goal.id !== id);

    saveData();
    renderGoals();
}

function renderGoals() {
    const container = document.getElementById("goalList");

    container.innerHTML = goals.length
        ? goals.map(goal => `
            <div class="goal-item">
                <input type="checkbox"
                    ${goal.completed ? "checked" : ""}
                    onchange="toggleGoal(${goal.id})">

                <span style="${goal.completed ? "text-decoration:line-through;opacity:.5" : ""}">
                    ${escapeHTML(goal.title)}
                </span>

                <button class="icon-btn delete-btn"
                    onclick="deleteGoal(${goal.id})">✕</button>
            </div>
        `).join("")
        : '<div class="empty">No goals added yet. Start setting your goals!</div>';
}

// =====================================
// NOTES MANAGEMENT
// =====================================

document.getElementById("noteForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const title = document.getElementById("noteTitle").value.trim();
    const content = document.getElementById("noteContent").value.trim();

    if (!title || !content) return;

    notes.push({
        id: Date.now(),
        title,
        content,
        createdAt: new Date().toLocaleDateString()
    });

    saveData();

    this.reset();
    renderNotes();
});

function editNote(id) {
    const note = notes.find(item => item.id === id);

    if (!note) return;

    const title = prompt("Edit note title:", note.title);
    if (title === null) return;

    const content = prompt("Edit note content:", note.content);
    if (content === null) return;

    if (!title.trim() || !content.trim()) {
        alert("Note title and content cannot be empty.");
        return;
    }

    note.title = title.trim();
    note.content = content.trim();

    saveData();
    renderNotes();
}

function deleteNote(id) {
    if (!confirm("Delete this note?")) return;

    notes = notes.filter(note => note.id !== id);

    saveData();
    renderNotes();
}

function renderNotes() {
    const container = document.getElementById("noteList");

    container.innerHTML = notes.length
        ? [...notes].reverse().map(note => `
            <div class="note-card">
                <h4>${escapeHTML(note.title)}</h4>
                <p>${escapeHTML(note.content)}</p>
                <small>${escapeHTML(note.createdAt)}</small>
                <div class="actions">
                    <button class="icon-btn"
                        onclick="editNote(${note.id})">✎ Edit</button>
                    <button class="icon-btn delete-btn"
                        onclick="deleteNote(${note.id})">Delete</button>
                </div>
            </div>
        `).join("")
        : '<div class="empty">No notes available. Create your first note!</div>';
}

// =====================================
// DARK / LIGHT MODE
// =====================================

const themeBtn = document.getElementById("themeBtn");

function loadTheme() {
    const theme = localStorage.getItem("smartTheme");

    document.body.classList.toggle("dark", theme === "dark");

    themeBtn.textContent = theme === "dark"
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";
}

themeBtn.addEventListener("click", function() {
    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    localStorage.setItem("smartTheme", isDark ? "dark" : "light");

    themeBtn.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";
});

// =====================================
// NAVIGATION
// =====================================

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function() {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
    });
});

// Close modal when clicking outside
document.getElementById("taskModal").addEventListener("click", function(e) {
    if (e.target === this) {
        closeTaskForm();
    }
});

// =====================================
// RENDER ALL
// =====================================

function renderAll() {
    renderTasks();
    renderGoals();
    renderNotes();
    updateDashboard();
    updateCharts();
}

// Start application
initializeApp();
