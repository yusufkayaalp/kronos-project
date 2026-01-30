const App = {
    currentPage: 'dashboard',

    init() {
        console.log('KRONOS MASTER initializing...');
        console.log('Document ready state:', document.readyState);

        // Check if we're logged in
        const loginScreen = document.getElementById('login-screen');
        const mainApp = document.getElementById('main-app');
        
        console.log('Login screen:', loginScreen ? 'found' : 'NOT FOUND');
        console.log('Main app:', mainApp ? 'found' : 'NOT FOUND');

        // Initialize all modules safely
        this.safeInit(Auth, 'Auth');
        this.safeInit(Timer, 'Timer');
        this.safeInit(Tasks, 'Tasks');
        this.safeInit(Rehab, 'Rehab');
        this.safeInit(Reports, 'Reports');

        // Setup navigation
        this.setupNavigation();

        // Setup mobile menu
        this.setupMobileMenu();

        // Setup quick actions
        this.setupQuickActions();

        // Setup calendar
        this.setupCalendar();

        // Update dashboard
        this.updateDashboard();

        // Initialize Lucide icons with retry
        this.initLucideIcons();

        console.log('KRONOS MASTER ready!');
    },

    initLucideIcons() {
        const tryInit = () => {
            if (typeof lucide !== 'undefined') {
                console.log('Lucide found, initializing icons...');
                try {
                    lucide.createIcons();
                    console.log('Lucide icons created successfully');
                } catch (e) {
                    console.error('Lucide error:', e);
                }
            } else {
                console.warn('Lucide not loaded yet, retrying...');
                setTimeout(tryInit, 100);
            }
        };
        tryInit();
    },

    safeInit(module, name) {
        try {
            if (module && typeof module.init === 'function') {
                module.init();
                console.log(`${name} initialized`);
            }
        } catch (e) {
            console.error(`Failed to initialize ${name}:`, e);
        }
    },

    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const pageName = item.getAttribute('data-page');
                if (pageName) {
                    this.navigateTo(pageName);
                    // Close mobile menu
                    this.closeMobileMenu();
                }
            });
        });
    },

    setupMobileMenu() {
        const menuBtn = document.getElementById('mobile-menu-btn');
        const sidebar = document.getElementById('sidebar');
        
        if (!menuBtn || !sidebar) return;
        
        menuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('mobile-open');
        });
        
        // Close on outside click
        document.addEventListener('click', (e) => {
            if (sidebar.classList.contains('mobile-open') && 
                !sidebar.contains(e.target) && 
                !menuBtn.contains(e.target)) {
                sidebar.classList.remove('mobile-open');
            }
        });
    },

    closeMobileMenu() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.remove('mobile-open');
        }
    },

    navigateTo(pageName) {
        // Update current page
        this.currentPage = pageName;

        // Update nav items
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            if (item.getAttribute('data-page') === pageName) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Update pages
        const pages = document.querySelectorAll('.page');
        pages.forEach(page => {
            if (page.id === `page-${pageName}`) {
                page.classList.add('active');
            } else {
                page.classList.remove('active');
            }
        });

        // Refresh data based on page
        if (pageName === 'analytics') {
            if (Reports && Reports.renderChart) {
                Reports.renderChart();
                Reports.updateStats();
            }
        } else if (pageName === 'calendar') {
            this.renderCalendar();
        }

        // Re-render Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    },

    setupQuickActions() {
        const quickActionBtns = document.querySelectorAll('[data-quick-action]');
        
        quickActionBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.getAttribute('data-quick-action');
                
                if (action === 'pomodoro') {
                    this.navigateTo('pomodoro');
                } else if (action === 'task') {
                    this.navigateTo('tasks');
                    setTimeout(() => {
                        if (Tasks && Tasks.showTaskInput) {
                            Tasks.showTaskInput();
                        }
                    }, 100);
                }
            });
        });
    },

    updateDashboard() {
        const sessions = this.getSessions();
        const today = new Date().toDateString();

        // Filter today's sessions
        const todaySessions = sessions.filter(s => {
            if (!s.date) return false;
            return new Date(s.date).toDateString() === today;
        });

        // Calculate totals
        const totalTime = todaySessions.reduce((sum, s) => sum + (s.duration || 0), 0);
        const totalQuestions = todaySessions.reduce((sum, s) => sum + (s.questions || 0), 0);
        const completedTasks = Tasks ? Tasks.getCompletedToday() : 0;

        // Update UI
        const elements = {
            'total-time-today': `${totalTime} dk`,
            'total-questions-today': `${totalQuestions} soru`,
            'summary-time': `${totalTime} dk`,
            'summary-questions': totalQuestions,
            'summary-tasks': completedTasks
        };

        Object.keys(elements).forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.textContent = elements[id];
            }
        });

        // Update streak
        this.updateStreak();
    },

    updateStreak() {
        const sessions = this.getSessions();
        const streakEl = document.getElementById('streak-count');
        if (!streakEl) return;

        // Calculate consecutive days
        const uniqueDays = new Set();
        sessions.forEach(s => {
            if (s.date) {
                uniqueDays.add(new Date(s.date).toDateString());
            }
        });

        const sortedDays = Array.from(uniqueDays)
            .map(d => new Date(d))
            .sort((a, b) => b - a);

        let streak = 0;
        let currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);

        for (const day of sortedDays) {
            day.setHours(0, 0, 0, 0);
            const diffDays = Math.floor((currentDate - day) / (1000 * 60 * 60 * 24));

            if (diffDays === streak) {
                streak++;
            } else {
                break;
            }
        }

        streakEl.textContent = streak;
    },

    getSessions() {
        try {
            const currentUser = Auth && Auth.currentUser ? Auth.currentUser.email : 'default';
            const storageKey = `kronos_sessions_${currentUser}`;
            const data = localStorage.getItem(storageKey);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('App: Failed to load sessions', e);
            return [];
        }
    },

    setupCalendar() {
        const prevBtn = document.getElementById('prev-month');
        const nextBtn = document.getElementById('next-month');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                this.changeMonth(-1);
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.changeMonth(1);
            });
        }

        this.currentDate = new Date();
        this.renderCalendar();
    },

    changeMonth(delta) {
        this.currentDate.setMonth(this.currentDate.getMonth() + delta);
        this.renderCalendar();
    },

    renderCalendar() {
        const monthEl = document.getElementById('current-month');
        const daysEl = document.getElementById('calendar-days');

        if (!monthEl || !daysEl) return;

        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();

        // Update month display
        const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
                           'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        monthEl.textContent = `${monthNames[month]} ${year}`;

        // Get first day of month and number of days
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        // Adjust for Monday start
        const offset = startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1;

        // Get sessions data
        const sessions = this.getSessions();
        const sessionDays = new Set();
        sessions.forEach(s => {
            if (s.date) {
                const date = new Date(s.date);
                if (date.getFullYear() === year && date.getMonth() === month) {
                    sessionDays.add(date.getDate());
                }
            }
        });

        // Clear previous days
        daysEl.innerHTML = '';

        // Add empty cells for offset
        for (let i = 0; i < offset; i++) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'calendar-day other-month';
            daysEl.appendChild(emptyDiv);
        }

        // Add days
        const today = new Date();
        for (let day = 1; day <= daysInMonth; day++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'calendar-day';
            dayDiv.textContent = day;

            // Check if today
            if (year === today.getFullYear() && 
                month === today.getMonth() && 
                day === today.getDate()) {
                dayDiv.classList.add('today');
            }

            // Check if has data
            if (sessionDays.has(day)) {
                dayDiv.classList.add('has-data');
                dayDiv.addEventListener('click', () => {
                    this.showDayDetails(year, month, day);
                });
            }

            daysEl.appendChild(dayDiv);
        }

        // Re-render Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    },

    showDayDetails(year, month, day) {
        const modal = document.getElementById('day-modal');
        const modalDate = document.getElementById('modal-date');
        const modalBody = document.getElementById('modal-body');

        if (!modal || !modalDate || !modalBody) return;

        const date = new Date(year, month, day);
        const dateString = date.toDateString();

        // Get sessions for this day
        const sessions = this.getSessions();
        const daySessions = sessions.filter(s => {
            if (!s.date) return false;
            return new Date(s.date).toDateString() === dateString;
        });

        // Update modal
        const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
                           'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        modalDate.textContent = `${day} ${monthNames[month]} ${year}`;

        // Render sessions
        modalBody.innerHTML = '';

        if (daySessions.length === 0) {
            modalBody.innerHTML = '<p style="color: var(--slate-400);">Bu günde veri yok</p>';
        } else {
            const totalTime = daySessions.reduce((sum, s) => sum + (s.duration || 0), 0);
            const totalQuestions = daySessions.reduce((sum, s) => sum + (s.questions || 0), 0);

            const summaryDiv = document.createElement('div');
            summaryDiv.className = 'day-detail-item';
            summaryDiv.innerHTML = `
                <h4>Özet</h4>
                <p>Toplam Çalışma: ${totalTime} dakika</p>
                <p>Toplam Soru: ${totalQuestions}</p>
                <p>Seans Sayısı: ${daySessions.length}</p>
            `;
            modalBody.appendChild(summaryDiv);

            // Group by subject
            const subjects = {};
            daySessions.forEach(s => {
                const subject = s.subject || 'Genel';
                if (!subjects[subject]) {
                    subjects[subject] = {
                        duration: 0,
                        questions: 0,
                        count: 0
                    };
                }
                subjects[subject].duration += s.duration || 0;
                subjects[subject].questions += s.questions || 0;
                subjects[subject].count++;
            });

            Object.keys(subjects).forEach(subject => {
                const data = subjects[subject];
                const subjectDiv = document.createElement('div');
                subjectDiv.className = 'day-detail-item';
                subjectDiv.innerHTML = `
                    <h4>${subject}</h4>
                    <p>Süre: ${data.duration} dakika</p>
                    <p>Soru: ${data.questions}</p>
                    <p>Seans: ${data.count}</p>
                `;
                modalBody.appendChild(subjectDiv);
            });
        }

        // Show modal
        modal.classList.add('active');

        // Close handlers
        const closeBtns = modal.querySelectorAll('.close-modal');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('active');
            });
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });

        // Re-render Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}
