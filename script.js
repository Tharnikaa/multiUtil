/* --- Tab Navigation --- */
function switchTab(tabId) {
    // Hide all sections
    document.querySelectorAll('.app-section').forEach(section => {
        section.classList.remove('active');
    });
    // Show target section
    document.getElementById(tabId).classList.add('active');

    // Update dock icons
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    // Find the button that called this (or matching by icon logic if needed, but simple onclick passes works)
    // Actually, we need to highlight the correct button based on the tabId
    const buttons = document.querySelectorAll('.nav-item');
    if (tabId === 'calculator') buttons[0].classList.add('active');
    if (tabId === 'calendar') buttons[1].classList.add('active');
    if (tabId === 'reminders') buttons[2].classList.add('active');
}

/* --- Status Bar Time --- */
function updateTime() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    // iPhone usually uses 24h or 12h without ampm in status bar top left, let's stick to 12h format simple
    hours = hours % 12;
    hours = hours ? hours : 12;
    document.getElementById('status-time').textContent = `${hours}:${minutes}`;
}
setInterval(updateTime, 1000);
updateTime();

/* --- Calculator Logic --- */
let calcExpression = '';
const display = document.getElementById('calc-display');

function updateDisplay() {
    display.innerText = calcExpression || '0';
}

function appendNum(num) {
    if (calcExpression === '0' && num !== '.') calcExpression = '';
    calcExpression += num;
    updateDisplay();
}

function setOp(op) {
    const lastChar = calcExpression.slice(-1);
    if ('/*-+'.includes(lastChar)) {
        calcExpression = calcExpression.slice(0, -1) + op;
    } else {
        calcExpression += op;
    }
    updateDisplay();
}

function clearCalc() {
    calcExpression = '';
    updateDisplay();
}

function toggleSign() {
    if (!calcExpression) return;
    // Simple logic: if it starts with -, remove it, else add it
    // This is basic, for a complex expression it might be tricky but sufficient for simple use
    if (calcExpression.startsWith('-')) {
        calcExpression = calcExpression.substring(1);
    } else {
        calcExpression = '-' + calcExpression;
    }
    updateDisplay();
}

function percent() {
    if (!calcExpression) return;
    try {
        const val = eval(calcExpression);
        calcExpression = (val / 100).toString();
        updateDisplay();
    } catch (e) {
        calcExpression = 'Error';
        updateDisplay();
        calcExpression = '';
    }
}

function calculate() {
    if (!calcExpression) return;
    try {
        // eval is dangerous in general web, but local safe calculator is fine
        const result = eval(calcExpression);
        if (result === undefined) throw new Error("Empty");
        calcExpression = result.toString();
        updateDisplay();
    } catch (e) {
        display.innerText = 'Error';
        calcExpression = '';
    }
}


/* --- Calendar Logic --- */
const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];
let currentDate = new Date();

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    document.getElementById('month-year-display').innerText = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const daysContainer = document.getElementById('calendar-days');
    daysContainer.innerHTML = '';

    // Empty slots for previous month days
    for (let i = 0; i < firstDay; i++) {
        const div = document.createElement('div');
        div.classList.add('empty');
        daysContainer.appendChild(div);
    }

    // Days
    const today = new Date();
    for (let i = 1; i <= daysInMonth; i++) {
        const div = document.createElement('div');
        div.innerText = i;
        if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            div.classList.add('today');
        }
        daysContainer.appendChild(div);
    }
}

function changeMonth(delta) {
    currentDate.setMonth(currentDate.getMonth() + delta);
    renderCalendar();
}

renderCalendar();


/* --- Reminders Logic --- */
let reminders = [];
try {
    reminders = JSON.parse(localStorage.getItem('tharnikaa_reminders')) || [];
} catch (e) {
    console.warn("LocalStorage access failed/restricted", e);
    reminders = [];
}

function saveReminders() {
    try {
        localStorage.setItem('tharnikaa_reminders', JSON.stringify(reminders));
    } catch (e) { console.warn(e); }
    renderReminders();
}

function renderReminders() {
    const list = document.getElementById('reminder-list');
    list.innerHTML = '';

    // Sort: Non-completed first, then by deadline
    reminders.sort((a, b) => {
        if (a.completed === b.completed) {
            return new Date(a.deadline) - new Date(b.deadline);
        }
        return a.completed ? 1 : -1;
    });

    reminders.forEach((r, index) => {
        const li = document.createElement('li');
        li.classList.add('reminder-item');
        if (r.completed) li.classList.add('completed');

        // Format Date
        const dateObj = new Date(r.deadline);
        const dateStr = dateObj.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

        li.innerHTML = `
            <div class="reminder-header">
                <span class="rem-subject">${r.subject}</span>
                <span class="rem-deadline"><i class="far fa-clock"></i> ${dateStr}</span>
            </div>
            <div class="rem-task">
                ${r.task}
            </div>
            ${r.resources ? `<div class="rem-resources"><i class="fas fa-link"></i> ${r.resources}</div>` : ''}
            <div class="rem-actions">
                <button class="action-btn btn-check" onclick="toggleReminder(${index})">
                    <i class="fas ${r.completed ? 'fa-undo' : 'fa-check'}"></i>
                </button>
                <button class="action-btn btn-delete" onclick="deleteReminder(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        list.appendChild(li);
    });
}

function addReminder() {
    const subject = document.getElementById('rem-subject').value.trim();
    const task = document.getElementById('rem-task').value.trim();
    const deadline = document.getElementById('rem-deadline').value;
    const resources = document.getElementById('rem-resources').value.trim();

    if (subject && task && deadline) {
        reminders.push({
            subject,
            task,
            deadline,
            resources,
            completed: false,
            notified: false
        });

        // Clear fields
        document.getElementById('rem-subject').value = '';
        document.getElementById('rem-task').value = '';
        document.getElementById('rem-deadline').value = '';
        document.getElementById('rem-resources').value = '';

        saveReminders();
    } else {
        alert("Please fill in Subject, Task, and Deadline!");
    }
}

function toggleReminder(index) {
    reminders[index].completed = !reminders[index].completed;
    saveReminders();
}

function deleteReminder(index) {
    if (confirm("Delete this task?")) {
        reminders.splice(index, 1);
        saveReminders();
    }
}

// Background Check for Deadlines
setInterval(() => {
    const now = new Date();
    let changed = false;
    reminders.forEach(r => {
        if (!r.completed && !r.notified && r.deadline) {
            const d = new Date(r.deadline);
            if (now >= d) {
                // Trigger Notification
                alert(`⏰ Reminder: ${r.subject}\nTask: ${r.task}`);
                r.notified = true;
                changed = true;
            }
        }
    });
    if (changed) saveReminders();
}, 10000); // Check every 10 seconds

renderReminders();
