const Tasks = {
    tasks: [],

    init() {
        const addTaskBtn = document.getElementById('add-task-btn');
        const saveTaskBtn = document.getElementById('save-task-btn');
        const cancelTaskBtn = document.getElementById('cancel-task-btn');
        const newTaskInput = document.getElementById('new-task-input');
        const completedHeader = document.getElementById('completed-header');

        if (!addTaskBtn || !saveTaskBtn || !cancelTaskBtn) {
            console.warn('Tasks: Control buttons not found');
            return;
        }

        // Load saved tasks
        this.loadTasks();

        // Add task button
        addTaskBtn.addEventListener('click', () => this.showTaskInput());

        // Save task button
        saveTaskBtn.addEventListener('click', () => this.saveTask());

        // Cancel button
        cancelTaskBtn.addEventListener('click', () => this.hideTaskInput());

        // Enter key to save
        if (newTaskInput) {
            newTaskInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.saveTask();
                }
            });
        }

        // Collapse/expand completed tasks
        if (completedHeader) {
            completedHeader.addEventListener('click', () => {
                completedHeader.classList.toggle('collapsed');
                const completedTasks = document.getElementById('completed-tasks');
                if (completedTasks) {
                    completedTasks.style.display = 
                        completedHeader.classList.contains('collapsed') ? 'none' : 'flex';
                }
            });
        }

        this.render();
        this.updateBadge();
    },

    showTaskInput() {
        const inputArea = document.querySelector('.task-input-area');
        const newTaskInput = document.getElementById('new-task-input');
        
        if (inputArea) {
            inputArea.style.display = 'flex';
        }
        if (newTaskInput) {
            newTaskInput.focus();
        }
    },

    hideTaskInput() {
        const inputArea = document.querySelector('.task-input-area');
        const newTaskInput = document.getElementById('new-task-input');
        
        if (inputArea) {
            inputArea.style.display = 'none';
        }
        if (newTaskInput) {
            newTaskInput.value = '';
        }
    },

    saveTask() {
        const newTaskInput = document.getElementById('new-task-input');
        if (!newTaskInput) return;

        const text = newTaskInput.value.trim();
        if (!text) return;

        const task = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.push(task);
        this.saveTasks();
        this.render();
        this.updateBadge();
        this.hideTaskInput();
    },

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().toISOString() : null;

        this.saveTasks();
        this.render();
        this.updateBadge();

        // Update dashboard if available
        if (typeof App !== 'undefined' && App.updateDashboard) {
            App.updateDashboard();
        }
    },

    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
        this.render();
        this.updateBadge();
    },

    render() {
        const activeContainer = document.getElementById('active-tasks');
        const completedContainer = document.getElementById('completed-tasks');

        if (!activeContainer || !completedContainer) {
            console.warn('Tasks: Task containers not found');
            return;
        }

        const activeTasks = this.tasks.filter(t => !t.completed);
        const completedTasks = this.tasks.filter(t => t.completed);

        // Render active tasks
        activeContainer.innerHTML = '';
        if (activeTasks.length === 0) {
            activeContainer.innerHTML = '<p style="color: var(--slate-500); padding: 1rem;">Henüz görev yok</p>';
        } else {
            activeTasks.forEach(task => {
                activeContainer.appendChild(this.createTaskElement(task));
            });
        }

        // Render completed tasks
        completedContainer.innerHTML = '';
        if (completedTasks.length === 0) {
            completedContainer.innerHTML = '<p style="color: var(--slate-500); padding: 1rem;">Tamamlanmış görev yok</p>';
        } else {
            completedTasks.forEach(task => {
                completedContainer.appendChild(this.createTaskElement(task));
            });
        }

        // Re-render lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    },

    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = 'task-item' + (task.completed ? ' completed' : '');

        const checkbox = document.createElement('div');
        checkbox.className = 'task-checkbox' + (task.completed ? ' checked' : '');
        checkbox.innerHTML = '<i data-lucide="check"></i>';
        checkbox.addEventListener('click', () => this.toggleTask(task.id));

        const text = document.createElement('span');
        text.className = 'task-text';
        text.textContent = task.text;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'task-delete';
        deleteBtn.innerHTML = '<i data-lucide="trash-2"></i>';
        deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

        div.appendChild(checkbox);
        div.appendChild(text);
        div.appendChild(deleteBtn);

        return div;
    },

    updateBadge() {
        const badge = document.getElementById('task-badge');
        if (!badge) return;

        const activeCount = this.tasks.filter(t => !t.completed).length;
        badge.textContent = activeCount;
        badge.style.display = activeCount > 0 ? 'block' : 'none';
    },

    saveTasks() {
        try {
            const currentUser = Auth && Auth.currentUser ? Auth.currentUser.email : 'default';
            const storageKey = `kronos_tasks_${currentUser}`;
            localStorage.setItem(storageKey, JSON.stringify(this.tasks));
        } catch (e) {
            console.error('Tasks: Failed to save', e);
        }
    },

    loadTasks() {
        try {
            const currentUser = Auth && Auth.currentUser ? Auth.currentUser.email : 'default';
            const storageKey = `kronos_tasks_${currentUser}`;
            const data = localStorage.getItem(storageKey);
            if (data) {
                this.tasks = JSON.parse(data);
            }
        } catch (e) {
            console.error('Tasks: Failed to load', e);
            this.tasks = [];
        }
    },

    getCompletedToday() {
        const today = new Date().toDateString();
        return this.tasks.filter(t => {
            if (!t.completed || !t.completedAt) return false;
            const completedDate = new Date(t.completedAt).toDateString();
            return completedDate === today;
        }).length;
    }
};
