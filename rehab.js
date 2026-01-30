const Rehab = {
    isBreathing: false,
    breathePhase: 0, // 0: inhale, 1: hold, 2: exhale
    breatheInterval: null,

    init() {
        const startBtn = document.getElementById('breathe-start');
        const stopBtn = document.getElementById('breathe-stop');
        const orb = document.getElementById('breathe-orb');

        if (!startBtn || !stopBtn || !orb) {
            console.warn('Rehab: Breathe elements not found');
            return;
        }

        startBtn.addEventListener('click', () => this.start());
        stopBtn.addEventListener('click', () => this.stop());

        // Click on orb to start
        orb.addEventListener('click', () => {
            if (!this.isBreathing) {
                this.start();
            }
        });
    },

    start() {
        if (this.isBreathing) return;

        this.isBreathing = true;
        this.breathePhase = 0;

        const startBtn = document.getElementById('breathe-start');
        const stopBtn = document.getElementById('breathe-stop');
        const orb = document.getElementById('breathe-orb');

        if (startBtn) startBtn.style.display = 'none';
        if (stopBtn) stopBtn.style.display = 'flex';
        if (orb) orb.classList.add('breathing');

        this.updateInstruction();
        this.runCycle();
    },

    stop() {
        if (!this.isBreathing) return;

        this.isBreathing = false;

        const startBtn = document.getElementById('breathe-start');
        const stopBtn = document.getElementById('breathe-stop');
        const orb = document.getElementById('breathe-orb');
        const instruction = document.getElementById('breathe-instruction');

        if (startBtn) startBtn.style.display = 'flex';
        if (stopBtn) stopBtn.style.display = 'none';
        if (orb) orb.classList.remove('breathing');
        if (instruction) instruction.textContent = 'Başlamak için tıklayın';

        if (this.breatheInterval) {
            clearInterval(this.breatheInterval);
            this.breatheInterval = null;
        }
    },

    runCycle() {
        if (!this.isBreathing) return;

        // Each phase lasts 4 seconds
        this.breatheInterval = setInterval(() => {
            if (!this.isBreathing) {
                if (this.breatheInterval) {
                    clearInterval(this.breatheInterval);
                }
                return;
            }

            this.breathePhase = (this.breathePhase + 1) % 3;
            this.updateInstruction();

            // Vibrate on phase change
            if ('vibrate' in navigator) {
                navigator.vibrate(50);
            }
        }, 4000);
    },

    updateInstruction() {
        const instruction = document.getElementById('breathe-instruction');
        if (!instruction) return;

        const instructions = [
            '🫁 Nefes Al (4 saniye)',
            '⏸️ Tut (4 saniye)',
            '💨 Nefes Ver (4 saniye)'
        ];

        instruction.textContent = instructions[this.breathePhase];

        // Add animation class
        instruction.style.animation = 'none';
        setTimeout(() => {
            instruction.style.animation = 'fadeIn 0.5s ease-in';
        }, 10);
    }
};
