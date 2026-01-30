const Timer = {
    workDuration: 25 * 60, // seconds
    breakDuration: 5 * 60,
    currentDuration: 25 * 60,
    remainingTime: 25 * 60,
    isRunning: false,
    isPaused: false,
    isWorkSession: true,
    startTime: null,
    pausedTime: 0,
    animationFrame: null,

    init() {
        const startBtn = document.getElementById('timer-start');
        const pauseBtn = document.getElementById('timer-pause');
        const resetBtn = document.getElementById('timer-reset');
        const workInput = document.getElementById('work-duration');
        const breakInput = document.getElementById('break-duration');
        const focusModeBtn = document.getElementById('focus-mode-btn');

        if (!startBtn || !pauseBtn || !resetBtn) {
            console.warn('Timer: Control buttons not found');
            return;
        }

        // Event listeners
        startBtn.addEventListener('click', () => this.start());
        pauseBtn.addEventListener('click', () => this.pause());
        resetBtn.addEventListener('click', () => this.reset());

        // Focus Mode button
        if (focusModeBtn) {
            focusModeBtn.addEventListener('click', () => this.activateFocusMode());
        }

        if (workInput) {
            workInput.addEventListener('change', (e) => {
                this.workDuration = parseInt(e.target.value) * 60;
                if (this.isWorkSession && !this.isRunning) {
                    this.currentDuration = this.workDuration;
                    this.remainingTime = this.workDuration;
                    this.updateDisplay();
                }
            });
        }

        if (breakInput) {
            breakInput.addEventListener('change', (e) => {
                this.breakDuration = parseInt(e.target.value) * 60;
                if (!this.isWorkSession && !this.isRunning) {
                    this.currentDuration = this.breakDuration;
                    this.remainingTime = this.breakDuration;
                    this.updateDisplay();
                }
            });
        }

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }

        this.updateDisplay();
    },

    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.isPaused = false;
        this.startTime = performance.now() - this.pausedTime;

        const startBtn = document.getElementById('timer-start');
        const pauseBtn = document.getElementById('timer-pause');
        
        if (startBtn) startBtn.style.display = 'none';
        if (pauseBtn) pauseBtn.style.display = 'flex';

        this.tick();
    },

    pause() {
        if (!this.isRunning) return;

        this.isRunning = false;
        this.isPaused = true;
        this.pausedTime = performance.now() - this.startTime;

        const startBtn = document.getElementById('timer-start');
        const pauseBtn = document.getElementById('timer-pause');
        
        if (startBtn) startBtn.style.display = 'flex';
        if (pauseBtn) pauseBtn.style.display = 'none';

        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
    },

    reset() {
        this.isRunning = false;
        this.isPaused = false;
        this.pausedTime = 0;
        this.remainingTime = this.currentDuration;

        const startBtn = document.getElementById('timer-start');
        const pauseBtn = document.getElementById('timer-pause');
        
        if (startBtn) startBtn.style.display = 'flex';
        if (pauseBtn) pauseBtn.style.display = 'none';

        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }

        this.updateDisplay();
    },

    tick() {
        if (!this.isRunning) return;

        const elapsed = performance.now() - this.startTime;
        const elapsedSeconds = Math.floor(elapsed / 1000);
        this.remainingTime = Math.max(0, this.currentDuration - elapsedSeconds);

        this.updateDisplay();

        if (this.remainingTime <= 0) {
            this.complete();
        } else {
            this.animationFrame = requestAnimationFrame(() => this.tick());
        }
    },

    complete() {
        this.isRunning = false;
        
        const startBtn = document.getElementById('timer-start');
        const pauseBtn = document.getElementById('timer-pause');
        
        if (startBtn) startBtn.style.display = 'flex';
        if (pauseBtn) pauseBtn.style.display = 'none';

        // Play sound (enhanced)
        this.playSound();

        // Vibrate (pattern: long-short-long)
        if ('vibrate' in navigator) {
            navigator.vibrate([500, 200, 500, 200, 500]);
        }

        // Show notification
        this.showNotification();

        // If work session, show question modal
        if (this.isWorkSession) {
            this.showSessionCompleteModal();
        } else {
            // If break session, just switch
            this.switchSession();
        }
    },

    showSessionCompleteModal() {
        const modal = document.getElementById('session-complete-modal');
        const saveBtn = document.getElementById('save-session-btn');
        const skipBtn = document.getElementById('skip-session-btn');
        const questionsInput = document.getElementById('session-questions-modal');

        if (!modal) return;

        modal.classList.add('active');

        // Focus on input
        if (questionsInput) {
            setTimeout(() => questionsInput.focus(), 100);
        }

        // Save handler
        const handleSave = () => {
            const questions = questionsInput ? parseInt(questionsInput.value) || 0 : 0;
            this.saveSession(questions);
            modal.classList.remove('active');
            this.switchSession();
            if (questionsInput) questionsInput.value = '0';
        };

        // Skip handler
        const handleSkip = () => {
            this.saveSession(0);
            modal.classList.remove('active');
            this.switchSession();
            if (questionsInput) questionsInput.value = '0';
        };

        // Remove old listeners
        if (saveBtn) {
            const newSaveBtn = saveBtn.cloneNode(true);
            saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);
            newSaveBtn.addEventListener('click', handleSave);
        }

        if (skipBtn) {
            const newSkipBtn = skipBtn.cloneNode(true);
            skipBtn.parentNode.replaceChild(newSkipBtn, skipBtn);
            newSkipBtn.addEventListener('click', handleSkip);
        }

        // Enter to save
        if (questionsInput) {
            const newInput = questionsInput.cloneNode(true);
            questionsInput.parentNode.replaceChild(newInput, questionsInput);
            newInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') handleSave();
            });
        }

        // Re-render lucide icons
        if (typeof lucide !== 'undefined') {
            setTimeout(() => lucide.createIcons(), 50);
        }
    },

    switchSession() {
        // Switch session type
        this.isWorkSession = !this.isWorkSession;
        this.currentDuration = this.isWorkSession ? this.workDuration : this.breakDuration;
        this.remainingTime = this.currentDuration;
        this.pausedTime = 0;

        this.updateDisplay();
    },

    saveSession(questions) {
        try {
            const subjectInput = document.getElementById('session-subject');
            const subject = subjectInput ? subjectInput.value.trim() : 'Genel';

            const durationMinutes = Math.floor(this.workDuration / 60);
            const avgSpeed = questions > 0 ? (durationMinutes / questions).toFixed(2) : 0;

            const session = {
                date: new Date().toISOString(),
                subject: subject,
                duration: durationMinutes,
                questions: questions,
                avgSpeed: parseFloat(avgSpeed) // dakika/soru
            };

            // Get current user email for user-specific storage
            const currentUser = Auth && Auth.currentUser ? Auth.currentUser.email : 'default';
            const storageKey = `kronos_sessions_${currentUser}`;

            // Get existing sessions
            let sessions = [];
            const data = localStorage.getItem(storageKey);
            if (data) {
                sessions = JSON.parse(data);
            }

            sessions.push(session);
            localStorage.setItem(storageKey, JSON.stringify(sessions));

            // Update dashboard
            if (typeof App !== 'undefined' && App.updateDashboard) {
                App.updateDashboard();
            }

        } catch (e) {
            console.error('Timer: Failed to save session', e);
        }
    },

    updateDisplay() {
        const displayEl = document.getElementById('timer-display');
        const labelEl = document.getElementById('timer-label');
        const progressEl = document.getElementById('timer-progress');

        if (displayEl) {
            const minutes = Math.floor(this.remainingTime / 60);
            const seconds = this.remainingTime % 60;
            displayEl.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }

        if (labelEl) {
            labelEl.textContent = this.isWorkSession ? 'Çalışma' : 'Mola';
        }

        if (progressEl) {
            const progress = (this.remainingTime / this.currentDuration);
            const circumference = 2 * Math.PI * 90; // radius = 90
            const offset = circumference * (1 - progress);
            progressEl.style.strokeDashoffset = offset;
        }
    },

    playSound() {
        // Create and play a simple beep
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    },

    activateFocusMode() {
        // Set to 25 minutes work, 5 minutes break
        this.workDuration = 25 * 60;
        this.breakDuration = 5 * 60;
        this.isWorkSession = true;
        this.currentDuration = this.workDuration;
        this.remainingTime = this.workDuration;
        this.pausedTime = 0;
        
        // Update inputs
        const workInput = document.getElementById('work-duration');
        const breakInput = document.getElementById('break-duration');
        const subjectInput = document.getElementById('session-subject');
        
        if (workInput) workInput.value = 25;
        if (breakInput) breakInput.value = 5;
        if (subjectInput) subjectInput.value = 'Odak';
        
        this.updateDisplay();
        
        // Visual feedback
        const focusBtn = document.getElementById('focus-mode-btn');
        if (focusBtn) {
            focusBtn.style.background = 'var(--success)';
            setTimeout(() => {
                focusBtn.style.background = '';
            }, 1000);
        }
    },

    showNotification() {
        if ('Notification' in window && Notification.permission === 'granted') {
            const title = this.isWorkSession ? 'Mola Zamanı!' : 'Çalışma Zamanı!';
            const body = this.isWorkSession ? 
                'Mola tamamlandı. Çalışmaya hazır mısın?' : 
                'Çalışma tamamlandı. Biraz dinlen!';

            new Notification(title, {
                body: body,
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            });
        }
    },

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
};
