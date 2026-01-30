const Reports = {
    chart: null,

    init() {
        const exportBtn = document.getElementById('export-pdf-btn');

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportPDF());
        }

        this.renderChart();
        this.updateStats();
    },

    renderChart() {
        const canvas = document.getElementById('weekly-chart');
        if (!canvas) {
            console.warn('Reports: Chart canvas not found');
            return;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Get sessions data
        const sessions = this.getSessions();
        const weeklyData = this.processWeeklyData(sessions);

        // Destroy existing chart
        if (this.chart) {
            this.chart.destroy();
        }

        // Create new chart
        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: weeklyData.labels,
                datasets: [{
                    label: 'Çalışma Süresi (dakika)',
                    data: weeklyData.durations,
                    backgroundColor: 'rgba(99, 102, 241, 0.6)',
                    borderColor: 'rgba(99, 102, 241, 1)',
                    borderWidth: 2,
                    borderRadius: 8
                }, {
                    label: 'Çözülen Soru',
                    data: weeklyData.questions,
                    backgroundColor: 'rgba(129, 140, 248, 0.6)',
                    borderColor: 'rgba(129, 140, 248, 1)',
                    borderWidth: 2,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        labels: {
                            color: '#cbd5e1',
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: '#1e293b',
                        titleColor: '#f1f5f9',
                        bodyColor: '#cbd5e1',
                        borderColor: '#334155',
                        borderWidth: 1
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#334155'
                        },
                        ticks: {
                            color: '#cbd5e1'
                        }
                    },
                    x: {
                        grid: {
                            color: '#334155'
                        },
                        ticks: {
                            color: '#cbd5e1'
                        }
                    }
                }
            }
        });
    },

    processWeeklyData(sessions) {
        const subjects = {};

        sessions.forEach(session => {
            const subject = session.subject || 'Genel';
            if (!subjects[subject]) {
                subjects[subject] = {
                    duration: 0,
                    questions: 0
                };
            }
            subjects[subject].duration += session.duration || 0;
            subjects[subject].questions += session.questions || 0;
        });

        const labels = Object.keys(subjects);
        const durations = labels.map(label => subjects[label].duration);
        const questions = labels.map(label => subjects[label].questions);

        return { labels, durations, questions };
    },

    updateStats() {
        const sessions = this.getSessions();
        
        // Total study time
        const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
        const totalHours = (totalMinutes / 60).toFixed(1);
        const totalTimeEl = document.getElementById('total-study-time');
        if (totalTimeEl) {
            totalTimeEl.textContent = `${totalHours} saat`;
        }

        // Total questions
        const totalQuestions = sessions.reduce((sum, s) => sum + (s.questions || 0), 0);
        const totalQuestionsEl = document.getElementById('total-questions');
        if (totalQuestionsEl) {
            totalQuestionsEl.textContent = totalQuestions;
        }

        // Average speed (questions per hour)
        let avgSpeed = 0;
        const sessionsWithQuestions = sessions.filter(s => s.questions > 0 && s.duration > 0);
        if (sessionsWithQuestions.length > 0) {
            const totalQuestionsValid = sessionsWithQuestions.reduce((sum, s) => sum + s.questions, 0);
            const totalMinutesValid = sessionsWithQuestions.reduce((sum, s) => sum + s.duration, 0);
            avgSpeed = ((totalQuestionsValid / totalMinutesValid) * 60).toFixed(1); // soru/saat
        }
        
        const avgProductivityEl = document.getElementById('avg-productivity');
        if (avgProductivityEl) {
            avgProductivityEl.textContent = `${avgSpeed} soru/saat`;
        }
    },

    getUniqueDays(sessions) {
        const days = new Set();
        sessions.forEach(session => {
            if (session.date) {
                const day = new Date(session.date).toDateString();
                days.add(day);
            }
        });
        return Array.from(days);
    },

    getSessions() {
        try {
            const currentUser = Auth && Auth.currentUser ? Auth.currentUser.email : 'default';
            const storageKey = `kronos_sessions_${currentUser}`;
            const data = localStorage.getItem(storageKey);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Reports: Failed to load sessions', e);
            return [];
        }
    },

    exportPDF() {
        if (typeof jspdf === 'undefined') {
            alert('PDF kütüphanesi yüklenemedi');
            return;
        }

        const { jsPDF } = jspdf;
        const doc = new jsPDF();

        const sessions = this.getSessions();
        const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
        const totalHours = (totalMinutes / 60).toFixed(1);
        const totalQuestions = sessions.reduce((sum, s) => sum + (s.questions || 0), 0);

        // Calculate average speed
        let avgSpeed = 0;
        const sessionsWithQuestions = sessions.filter(s => s.questions > 0 && s.duration > 0);
        if (sessionsWithQuestions.length > 0) {
            const totalQuestionsValid = sessionsWithQuestions.reduce((sum, s) => sum + s.questions, 0);
            const totalMinutesValid = sessionsWithQuestions.reduce((sum, s) => sum + s.duration, 0);
            avgSpeed = ((totalQuestionsValid / totalMinutesValid) * 60).toFixed(1);
        }

        // Title
        doc.setFontSize(20);
        doc.setTextColor(99, 102, 241);
        doc.text('KRONOS MASTER', 105, 20, { align: 'center' });

        doc.setFontSize(14);
        doc.setTextColor(100, 100, 100);
        doc.text('Haftalik Calisma Raporu', 105, 30, { align: 'center' });

        // Date
        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        const today = new Date().toLocaleDateString('tr-TR');
        doc.text(`Rapor Tarihi: ${today}`, 105, 38, { align: 'center' });

        // Stats
        doc.setFontSize(12);
        doc.setTextColor(50, 50, 50);

        let y = 55;
        doc.text('OZET ISTATISTIKLER', 20, y);
        y += 10;

        doc.setFontSize(11);
        doc.setTextColor(80, 80, 80);
        
        doc.text(`Toplam Calisma Suresi: ${totalHours} saat`, 20, y);
        y += 8;
        
        doc.text(`Toplam Cozulen Soru: ${totalQuestions}`, 20, y);
        y += 8;
        
        doc.text(`Toplam Seans Sayisi: ${sessions.length}`, 20, y);
        y += 8;

        doc.text(`Ortalama Hiz: ${avgSpeed} soru/saat`, 20, y);
        y += 15;

        // Subject breakdown
        doc.setFontSize(12);
        doc.setTextColor(50, 50, 50);
        doc.text('DERS BAZLI DETAY', 20, y);
        y += 10;

        const weeklyData = this.processWeeklyData(sessions);
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);

        weeklyData.labels.forEach((label, index) => {
            const duration = weeklyData.durations[index];
            const questions = weeklyData.questions[index];
            const speed = questions > 0 && duration > 0 ? ((questions / duration) * 60).toFixed(1) : 0;
            doc.text(`${label}: ${duration} dk, ${questions} soru (${speed} soru/saat)`, 25, y);
            y += 7;

            // New page if needed
            if (y > 270) {
                doc.addPage();
                y = 20;
            }
        });

        // Footer
        y = 280;
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text('KRONOS MASTER - Academic Operating System', 105, y, { align: 'center' });

        // Save
        doc.save(`kronos-rapor-${today}.pdf`);
    }
};
