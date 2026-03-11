// ==========================================================
//  Student Management System — Frontend Logic
//  Clean, professional. No emojis in dynamic content.
// ==========================================================

const API_BASE = 'http://localhost:4000/api';

// ===== Theme Toggle =====
(function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('themeToggle');
        if (btn) {
            btn.addEventListener('click', () => {
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                const next = isDark ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem('theme', next);
            });
        }
    });
})();

// ===== Mobile Sidebar Toggle =====
document.addEventListener('DOMContentLoaded', () => {
    const menuBtn = document.getElementById('menuBtn');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (menuBtn && sidebar && overlay) {
        menuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            overlay.classList.toggle('active');
        });
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }
});

// ===== Toast System =====
function showToast(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        container.id = 'toastContainer';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML =
        '<span class="toast-message">' + message + '</span>' +
        '<button class="toast-close" onclick="this.parentElement.classList.add(\'toast-exit\'); setTimeout(() => this.parentElement.remove(), 250)">&times;</button>';
    container.appendChild(toast);
    setTimeout(() => {
        if (toast.parentElement) {
            toast.classList.add('toast-exit');
            setTimeout(() => toast.remove(), 250);
        }
    }, 3500);
}

// ===== Utilities =====
function getGrade(pct) {
    if (pct >= 90) return { letter: 'A+', css: 'g-a' };
    if (pct >= 80) return { letter: 'A',  css: 'g-a' };
    if (pct >= 70) return { letter: 'B',  css: 'g-b' };
    if (pct >= 60) return { letter: 'C',  css: 'g-c' };
    return { letter: 'D', css: 'g-d' };
}

function getLevel(pct) {
    if (pct >= 75) return 'high';
    if (pct >= 50) return 'medium';
    return 'low';
}

function fmtDate(d) {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtDay(d) {
    return new Date(d).toLocaleDateString('en-US', { weekday: 'short' });
}

// =============================================
//  PARENT LOGIN
// =============================================
if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
    const form = document.getElementById('loginForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const err = document.getElementById('errorMessage');
            const btn = document.getElementById('loginBtn');

            btn.classList.add('btn-loading');
            btn.textContent = 'Signing in...';
            err.style.display = 'none';

            try {
                const res = await fetch(API_BASE + '/parents/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();

                if (data.success) {
                    localStorage.setItem('parentId', data.parent.id);
                    localStorage.setItem('parentName', data.parent.name);
                    localStorage.setItem('studentName', data.parent.student.name);
                    showToast('Login successful', 'success');
                    setTimeout(() => { window.location.href = 'dashboard.html'; }, 600);
                } else {
                    btn.classList.remove('btn-loading');
                    btn.textContent = 'Sign In';
                    err.textContent = data.error || 'Invalid credentials';
                    err.style.display = 'block';
                    showToast('Login failed', 'error');
                }
            } catch (error) {
                btn.classList.remove('btn-loading');
                btn.textContent = 'Sign In';
                err.textContent = 'Network error. Is the server running?';
                err.style.display = 'block';
                showToast('Connection error', 'error');
            }
        });
    }
}

// =============================================
//  PARENT DASHBOARD
// =============================================
if (window.location.pathname.includes('dashboard.html')) {
    document.addEventListener('DOMContentLoaded', async () => {
        const parentId = localStorage.getItem('parentId');
        if (!parentId) { window.location.href = 'index.html'; return; }

        const parentName = localStorage.getItem('parentName') || 'Parent';
        const nameEl = document.getElementById('parentNameDisplay');
        const avatarEl = document.getElementById('welcomeAvatar');
        if (nameEl) nameEl.textContent = parentName;
        if (avatarEl) avatarEl.textContent = parentName.charAt(0).toUpperCase();

        await loadDashboard(parentId);
    });
}

async function loadDashboard(parentId) {
    const loading = document.getElementById('loading');
    const content = document.getElementById('dashboardContent');
    const errBox = document.getElementById('errorContent');

    try {
        const res = await fetch(API_BASE + '/parents/child/' + parentId);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load data');

        // Student info
        document.getElementById('studentName').textContent = data.student.name;
        document.getElementById('studentRoll').textContent = data.student.roll_no;
        document.getElementById('studentClass').textContent = data.student.class;

        // Calculate stats
        const marks = data.marks || [];
        const attendance = data.attendance || [];

        const totalSubjects = marks.length;
        const avg = marks.length
            ? (marks.reduce((s, m) => s + (m.marks / m.total) * 100, 0) / marks.length).toFixed(1)
            : 0;
        const best = marks.length ? Math.max(...marks.map(m => m.marks)) : 0;
        const present = attendance.filter(a => a.status === 'Present').length;
        const absent = attendance.filter(a => a.status === 'Absent').length;
        const total = attendance.length;
        const attPct = total ? ((present / total) * 100).toFixed(1) : 0;

        // Stats cards
        document.getElementById('statSubjects').textContent = totalSubjects;
        document.getElementById('statAverage').textContent = avg + '%';
        document.getElementById('statBest').textContent = best;
        document.getElementById('statAttendance').textContent = attPct + '%';

        // Marks
        const mc = document.getElementById('marksContainer');
        if (marks.length) {
            mc.innerHTML = marks.map(m => {
                const pct = ((m.marks / m.total) * 100).toFixed(1);
                const grade = getGrade(parseFloat(pct));
                const level = getLevel(parseFloat(pct));
                return '' +
                    '<div class="mark-card">' +
                        '<div class="mark-card-accent ' + level + '"></div>' +
                        '<div class="mark-header">' +
                            '<div>' +
                                '<div class="mark-subject">' + m.subject + '</div>' +
                            '</div>' +
                            '<div class="mark-score">' + m.marks + '<span>/' + m.total + '</span></div>' +
                        '</div>' +
                        '<div class="mark-progress">' +
                            '<div class="mark-progress-bar ' + level + '" style="width:' + pct + '%"></div>' +
                        '</div>' +
                        '<div class="mark-footer">' +
                            '<span class="mark-percentage">' + pct + '%</span>' +
                            '<span class="grade-tag ' + grade.css + '">' + grade.letter + '</span>' +
                        '</div>' +
                    '</div>';
            }).join('');
        } else {
            mc.innerHTML = '<div class="empty-state"><div class="empty-icon"><svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg></div><p>No marks recorded yet</p></div>';
        }

        // Attendance ring
        const ring = document.getElementById('attendanceRing');
        const circ = 2 * Math.PI * 30; // r=30
        const offset = circ - (circ * attPct / 100);
        ring.style.strokeDasharray = circ;
        setTimeout(() => { ring.style.strokeDashoffset = offset; }, 200);

        // Ring color
        if (attPct >= 75) ring.style.stroke = '#6fc4a8';
        else if (attPct >= 50) ring.style.stroke = '#f4b942';
        else ring.style.stroke = '#d64545';

        document.getElementById('attendancePercent').textContent = attPct + '%';
        document.getElementById('presentCount').textContent = present + ' Present';
        document.getElementById('absentCount').textContent = absent + ' Absent';

        // Attendance table
        const tbody = document.getElementById('attendanceTable');
        if (attendance.length) {
            tbody.innerHTML = attendance.map(r => {
                const cls = r.status.toLowerCase();
                return '<tr>' +
                    '<td>' + fmtDate(r.date) + '</td>' +
                    '<td>' + fmtDay(r.date) + '</td>' +
                    '<td><span class="status-pill status-' + cls + '">' + r.status + '</span></td>' +
                '</tr>';
            }).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;padding:28px;color:#8294a8;">No attendance records</td></tr>';
        }

        // Show
        loading.style.display = 'none';
        content.style.display = 'block';

    } catch (error) {
        loading.style.display = 'none';
        errBox.textContent = error.message;
        errBox.style.display = 'block';
        showToast('Failed to load dashboard', 'error');
    }
}

// ===== Logout =====
function logout() {
    localStorage.removeItem('parentId');
    localStorage.removeItem('parentName');
    localStorage.removeItem('studentName');
    window.location.href = 'index.html';
}
