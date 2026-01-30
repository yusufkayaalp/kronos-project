const Auth = {
    currentUser: null,
    trialDays: 7,
    isPro: false,

    init() {
        const loginBtn = document.getElementById('login-btn');
        const logoutBtn = document.getElementById('logout-btn');
        const loginEmail = document.getElementById('login-email');
        const loginPassword = document.getElementById('login-password');
        const forgotPasswordLink = document.getElementById('forgot-password-link');
        const registerLink = document.getElementById('register-link');

        if (!loginBtn || !logoutBtn) {
            console.warn('Auth: Login/logout buttons not found');
            return;
        }

        // Register link handler
        if (registerLink) {
            registerLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showRegisterModal();
            });
        }

        // Forgot password handler
        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showPasswordResetModal();
            });
        }

        // Check if already logged in
        const savedUser = this.loadUser();
        if (savedUser) {
            this.currentUser = savedUser;
            this.showApp();
        }

        // Login handler
        loginBtn.addEventListener('click', () => this.login());
        
        // Enter key on login
        if (loginEmail && loginPassword) {
            loginEmail.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.login();
            });
            loginPassword.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.login();
            });
        }

        // Logout handler
        logoutBtn.addEventListener('click', () => this.logout());

        // Check trial status
        this.updateTrialStatus();
    },

    login() {
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        const errorDiv = document.getElementById('login-error');

        if (!emailInput || !passwordInput || !errorDiv) {
            console.warn('Auth: Login elements not found');
            return;
        }

        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        // Clear previous error
        errorDiv.textContent = '';

        // Validate
        if (!email || !password) {
            errorDiv.textContent = 'Email ve şifre gerekli';
            return;
        }

        // Check if user exists
        const users = this.getAllUsers();
        const user = users.find(u => u.email === email);

        if (!user) {
            errorDiv.textContent = 'Kullanıcı bulunamadı. Hesap oluşturun.';
            return;
        }

        // Check password (simple comparison for demo, should be hashed in production)
        if (user.password !== password) {
            errorDiv.textContent = 'Geçersiz şifre';
            return;
        }

        // Login successful
        this.currentUser = {
            email: user.email,
            name: user.name,
            loginDate: new Date().toISOString(),
            isPro: user.isPro || false,
            registeredAt: user.registeredAt
        };
        
        this.saveUser(this.currentUser);
        this.showApp();
    },

    logout() {
        this.currentUser = null;
        localStorage.removeItem('kronos_user');
        
        const loginScreen = document.getElementById('login-screen');
        const mainApp = document.getElementById('main-app');
        
        if (loginScreen && mainApp) {
            loginScreen.classList.add('active');
            mainApp.classList.remove('active');
        }

        // Clear form
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        if (emailInput) emailInput.value = '';
        if (passwordInput) passwordInput.value = '';
    },

    showApp() {
        const loginScreen = document.getElementById('login-screen');
        const mainApp = document.getElementById('main-app');
        
        if (loginScreen && mainApp) {
            loginScreen.classList.remove('active');
            mainApp.classList.add('active');
        }

        // Update UI with user info
        const userEmailEl = document.getElementById('user-email');
        if (userEmailEl && this.currentUser) {
            // Show name if available, otherwise email
            const displayName = this.currentUser.name || this.currentUser.email;
            userEmailEl.textContent = displayName;
        }

        this.updateTrialStatus();

        // Re-render lucide icons
        if (typeof lucide !== 'undefined') {
            setTimeout(() => {
                lucide.createIcons();
            }, 100);
        }
    },

    saveUser(user) {
        try {
            localStorage.setItem('kronos_user', JSON.stringify(user));
        } catch (e) {
            console.error('Auth: Failed to save user', e);
        }
    },

    loadUser() {
        try {
            const data = localStorage.getItem('kronos_user');
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Auth: Failed to load user', e);
            return null;
        }
    },

    updateTrialStatus() {
        if (!this.currentUser) return;

        const trialStatusEl = document.getElementById('trial-status');
        if (!trialStatusEl) return;

        const loginDate = new Date(this.currentUser.loginDate);
        const now = new Date();
        const daysPassed = Math.floor((now - loginDate) / (1000 * 60 * 60 * 24));
        const daysLeft = Math.max(0, this.trialDays - daysPassed);

        if (this.currentUser.isPro) {
            trialStatusEl.textContent = 'PRO Üye';
            trialStatusEl.style.color = 'var(--success)';
        } else if (daysLeft > 0) {
            trialStatusEl.textContent = `${daysLeft} gün deneme`;
            trialStatusEl.style.color = 'var(--warning)';
        } else {
            trialStatusEl.textContent = 'Deneme bitti';
            trialStatusEl.style.color = 'var(--error)';
            this.showUpgradeModal();
        }
    },

    showUpgradeModal() {
        const modal = document.getElementById('membership-modal');
        if (!modal) return;

        modal.classList.add('active');

        // Close handlers
        const closeBtns = modal.querySelectorAll('.close-modal');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('active');
            });
        });

        // Upgrade button
        const upgradeBtn = document.getElementById('upgrade-btn');
        if (upgradeBtn) {
            upgradeBtn.addEventListener('click', () => {
                this.upgradeToPro();
            });
        }

        // Click outside to close
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    },

    upgradeToPro() {
        // Simulate payment
        alert('Ödeme simülasyonu: $0.99 işlendi ✓');
        
        if (this.currentUser) {
            this.currentUser.isPro = true;
            this.saveUser(this.currentUser);
            this.updateTrialStatus();
        }

        const modal = document.getElementById('membership-modal');
        if (modal) {
            modal.classList.remove('active');
        }
    },

    showPasswordResetModal() {
        const modal = document.getElementById('password-reset-modal');
        if (!modal) return;

        // Reset all steps
        document.getElementById('reset-step-1').style.display = 'block';
        document.getElementById('reset-step-2').style.display = 'none';
        document.getElementById('reset-step-3').style.display = 'none';

        // Clear inputs
        const resetEmail = document.getElementById('reset-email');
        const resetCode = document.getElementById('reset-code');
        const newPassword = document.getElementById('new-password');
        const newPasswordConfirm = document.getElementById('new-password-confirm');
        
        if (resetEmail) resetEmail.value = '';
        if (resetCode) resetCode.value = '';
        if (newPassword) newPassword.value = '';
        if (newPasswordConfirm) newPasswordConfirm.value = '';

        // Clear errors
        ['reset-error-1', 'reset-error-2', 'reset-error-3'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = '';
        });

        modal.classList.add('active');

        // Setup handlers
        this.setupPasswordResetHandlers();

        // Close handlers
        const closeBtns = modal.querySelectorAll('.close-modal');
        closeBtns.forEach(btn => {
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
            newBtn.addEventListener('click', () => {
                modal.classList.remove('active');
            });
        });

        // Click outside to close
        const clickHandler = (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
                modal.removeEventListener('click', clickHandler);
            }
        };
        modal.addEventListener('click', clickHandler);

        // Re-render lucide icons
        if (typeof lucide !== 'undefined') {
            setTimeout(() => lucide.createIcons(), 50);
        }
    },

    setupPasswordResetHandlers() {
        const sendCodeBtn = document.getElementById('send-reset-code-btn');
        const verifyCodeBtn = document.getElementById('verify-code-btn');
        const resendCodeBtn = document.getElementById('resend-code-btn');
        const changePasswordBtn = document.getElementById('change-password-btn');

        // Send code
        if (sendCodeBtn) {
            const newBtn = sendCodeBtn.cloneNode(true);
            sendCodeBtn.parentNode.replaceChild(newBtn, sendCodeBtn);
            newBtn.addEventListener('click', () => this.sendResetCode());
        }

        // Verify code
        if (verifyCodeBtn) {
            const newBtn = verifyCodeBtn.cloneNode(true);
            verifyCodeBtn.parentNode.replaceChild(newBtn, verifyCodeBtn);
            newBtn.addEventListener('click', () => this.verifyResetCode());
        }

        // Resend code
        if (resendCodeBtn) {
            const newBtn = resendCodeBtn.cloneNode(true);
            resendCodeBtn.parentNode.replaceChild(newBtn, resendCodeBtn);
            newBtn.addEventListener('click', () => this.sendResetCode(true));
        }

        // Change password
        if (changePasswordBtn) {
            const newBtn = changePasswordBtn.cloneNode(true);
            changePasswordBtn.parentNode.replaceChild(newBtn, changePasswordBtn);
            newBtn.addEventListener('click', () => this.changePassword());
        }

        // Enter key handlers
        const resetEmail = document.getElementById('reset-email');
        if (resetEmail) {
            resetEmail.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendResetCode();
            });
        }

        const resetCode = document.getElementById('reset-code');
        if (resetCode) {
            resetCode.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.verifyResetCode();
            });
        }

        const newPassword = document.getElementById('new-password');
        const newPasswordConfirm = document.getElementById('new-password-confirm');
        if (newPasswordConfirm) {
            newPasswordConfirm.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.changePassword();
            });
        }
    },

    sendResetCode(isResend = false) {
        const emailInput = document.getElementById('reset-email');
        const errorDiv = document.getElementById('reset-error-1');

        if (!emailInput || !errorDiv) return;

        const email = emailInput.value.trim();

        // Clear error
        errorDiv.textContent = '';

        // Validate email
        if (!email) {
            errorDiv.textContent = 'Email adresi gerekli';
            emailInput.focus();
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            errorDiv.textContent = 'Geçerli bir email adresi girin';
            emailInput.focus();
            return;
        }

        // Check if user exists
        const users = this.getAllUsers();
        const user = users.find(u => u.email === email);

        if (!user) {
            errorDiv.textContent = 'Bu email ile kayıtlı kullanıcı bulunamadı';
            emailInput.focus();
            return;
        }

        // Generate 6-digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();

        // Store reset data (expires in 10 minutes)
        const resetData = {
            email: email,
            code: code,
            expiresAt: Date.now() + (10 * 60 * 1000) // 10 minutes
        };
        localStorage.setItem('kronos_password_reset', JSON.stringify(resetData));

        // Show step 2
        document.getElementById('reset-step-1').style.display = 'none';
        document.getElementById('reset-step-2').style.display = 'block';

        // Display email and code (demo mode)
        const emailDisplay = document.getElementById('reset-email-display');
        const codeDisplay = document.getElementById('demo-code-display');
        if (emailDisplay) emailDisplay.textContent = email;
        if (codeDisplay) codeDisplay.textContent = code;

        // Focus on code input
        const codeInput = document.getElementById('reset-code');
        if (codeInput) {
            setTimeout(() => codeInput.focus(), 100);
        }

        // Show message
        if (isResend) {
            const errorDiv2 = document.getElementById('reset-error-2');
            if (errorDiv2) {
                errorDiv2.textContent = 'Yeni kod gönderildi!';
                errorDiv2.style.color = 'var(--success)';
                setTimeout(() => {
                    errorDiv2.textContent = '';
                    errorDiv2.style.color = '';
                }, 3000);
            }
        }

        // Re-render icons
        if (typeof lucide !== 'undefined') {
            setTimeout(() => lucide.createIcons(), 50);
        }

        // In real app: Send email here
        console.log('Password reset code (demo):', code);
    },

    verifyResetCode() {
        const codeInput = document.getElementById('reset-code');
        const errorDiv = document.getElementById('reset-error-2');

        if (!codeInput || !errorDiv) return;

        const code = codeInput.value.trim();

        // Clear error
        errorDiv.textContent = '';
        errorDiv.style.color = '';

        // Validate code
        if (!code) {
            errorDiv.textContent = 'Kod gerekli';
            codeInput.focus();
            return;
        }

        if (code.length !== 6) {
            errorDiv.textContent = 'Kod 6 haneli olmalı';
            codeInput.focus();
            return;
        }

        // Get stored reset data
        const resetDataStr = localStorage.getItem('kronos_password_reset');
        if (!resetDataStr) {
            errorDiv.textContent = 'Oturum süresi doldu. Lütfen yeni kod isteyin.';
            return;
        }

        const resetData = JSON.parse(resetDataStr);

        // Check expiration
        if (Date.now() > resetData.expiresAt) {
            errorDiv.textContent = 'Kod süresi doldu. Lütfen yeni kod isteyin.';
            localStorage.removeItem('kronos_password_reset');
            return;
        }

        // Verify code
        if (code !== resetData.code) {
            errorDiv.textContent = 'Hatalı kod. Lütfen kontrol edin.';
            codeInput.focus();
            return;
        }

        // Code is correct, show step 3
        document.getElementById('reset-step-2').style.display = 'none';
        document.getElementById('reset-step-3').style.display = 'block';

        // Focus on password input
        const passwordInput = document.getElementById('new-password');
        if (passwordInput) {
            setTimeout(() => passwordInput.focus(), 100);
        }
    },

    changePassword() {
        const newPasswordInput = document.getElementById('new-password');
        const confirmInput = document.getElementById('new-password-confirm');
        const errorDiv = document.getElementById('reset-error-3');

        if (!newPasswordInput || !confirmInput || !errorDiv) return;

        const newPassword = newPasswordInput.value.trim();
        const confirm = confirmInput.value.trim();

        // Clear error
        errorDiv.textContent = '';

        // Validate
        if (!newPassword) {
            errorDiv.textContent = 'Yeni şifre gerekli';
            newPasswordInput.focus();
            return;
        }

        if (newPassword.length < 6) {
            errorDiv.textContent = 'Şifre en az 6 karakter olmalı';
            newPasswordInput.focus();
            return;
        }

        if (newPassword !== confirm) {
            errorDiv.textContent = 'Şifreler eşleşmiyor';
            confirmInput.focus();
            return;
        }

        // Get reset data
        const resetDataStr = localStorage.getItem('kronos_password_reset');
        if (!resetDataStr) {
            errorDiv.textContent = 'Oturum hatası. Lütfen baştan başlayın.';
            return;
        }

        const resetData = JSON.parse(resetDataStr);

        // Update user password
        const users = this.getAllUsers();
        const user = users.find(u => u.email === resetData.email);

        if (!user) {
            errorDiv.textContent = 'Kullanıcı bulunamadı';
            return;
        }

        // Update password
        user.password = newPassword;
        this.saveAllUsers(users);

        // Clear reset data
        localStorage.removeItem('kronos_password_reset');

        // Close modal
        const modal = document.getElementById('password-reset-modal');
        if (modal) {
            modal.classList.remove('active');
        }

        // Show success message
        alert('✅ Şifreniz başarıyla değiştirildi!\n\nYeni şifrenizle giriş yapabilirsiniz.');
    },

    showRegisterModal() {
        const modal = document.getElementById('register-modal');
        if (!modal) return;

        modal.classList.add('active');

        // Get elements
        const nameInput = document.getElementById('register-name');
        const emailInput = document.getElementById('register-email');
        const passwordInput = document.getElementById('register-password');
        const confirmInput = document.getElementById('register-password-confirm');
        const submitBtn = document.getElementById('register-submit-btn');
        const backToLogin = document.getElementById('back-to-login');
        const errorDiv = document.getElementById('register-error');

        // Clear previous values
        if (nameInput) nameInput.value = '';
        if (emailInput) emailInput.value = '';
        if (passwordInput) passwordInput.value = '';
        if (confirmInput) confirmInput.value = '';
        if (errorDiv) errorDiv.textContent = '';

        // Submit handler
        if (submitBtn) {
            const newSubmitBtn = submitBtn.cloneNode(true);
            submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
            newSubmitBtn.addEventListener('click', () => this.register());
        }

        // Back to login handler
        if (backToLogin) {
            backToLogin.addEventListener('click', (e) => {
                e.preventDefault();
                modal.classList.remove('active');
            });
        }

        // Close handlers
        const closeBtns = modal.querySelectorAll('.close-modal');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('active');
            });
        });

        // Click outside to close
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });

        // Enter key handlers
        [nameInput, emailInput, passwordInput, confirmInput].forEach(input => {
            if (input) {
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') this.register();
                });
            }
        });

        // Focus on name input
        if (nameInput) {
            setTimeout(() => nameInput.focus(), 100);
        }

        // Re-render lucide icons
        if (typeof lucide !== 'undefined') {
            setTimeout(() => lucide.createIcons(), 50);
        }
    },

    register() {
        const nameInput = document.getElementById('register-name');
        const emailInput = document.getElementById('register-email');
        const passwordInput = document.getElementById('register-password');
        const confirmInput = document.getElementById('register-password-confirm');
        const errorDiv = document.getElementById('register-error');

        if (!nameInput || !emailInput || !passwordInput || !confirmInput || !errorDiv) {
            console.warn('Auth: Register elements not found');
            return;
        }

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();
        const confirm = confirmInput.value.trim();

        // Clear previous error
        errorDiv.textContent = '';

        // Validate
        if (!name) {
            errorDiv.textContent = 'Ad Soyad gerekli';
            nameInput.focus();
            return;
        }

        if (!email) {
            errorDiv.textContent = 'Email gerekli';
            emailInput.focus();
            return;
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            errorDiv.textContent = 'Geçerli bir email adresi girin';
            emailInput.focus();
            return;
        }

        if (!password) {
            errorDiv.textContent = 'Şifre gerekli';
            passwordInput.focus();
            return;
        }

        if (password.length < 6) {
            errorDiv.textContent = 'Şifre en az 6 karakter olmalı';
            passwordInput.focus();
            return;
        }

        if (password !== confirm) {
            errorDiv.textContent = 'Şifreler eşleşmiyor';
            confirmInput.focus();
            return;
        }

        // Check if user already exists
        const users = this.getAllUsers();
        if (users.find(u => u.email === email)) {
            errorDiv.textContent = 'Bu email ile kayıtlı kullanıcı var';
            emailInput.focus();
            return;
        }

        // Create new user
        const newUser = {
            email: email,
            name: name,
            password: password, // In production, this should be hashed!
            registeredAt: new Date().toISOString(),
            isPro: false
        };

        // Save to users list
        users.push(newUser);
        this.saveAllUsers(users);

        // Auto login
        this.currentUser = {
            email: newUser.email,
            name: newUser.name,
            loginDate: new Date().toISOString(),
            isPro: false,
            registeredAt: newUser.registeredAt
        };

        this.saveUser(this.currentUser);

        // Close modal and show app
        const modal = document.getElementById('register-modal');
        if (modal) {
            modal.classList.remove('active');
        }

        this.showApp();

        // Show welcome message
        setTimeout(() => {
            alert(`Hoş geldiniz ${name}! 🎉\n\nHesabınız başarıyla oluşturuldu.\n7 günlük deneme süreniz başladı.`);
        }, 500);
    },

    getAllUsers() {
        try {
            const data = localStorage.getItem('kronos_all_users');
            const users = data ? JSON.parse(data) : [];
            
            // Add demo user if not exists
            if (!users.find(u => u.email === 'admin@kronos.pro')) {
                users.push({
                    email: 'admin@kronos.pro',
                    name: 'Demo Admin',
                    password: 'admin123',
                    registeredAt: '2026-01-01T00:00:00.000Z',
                    isPro: true
                });
            }
            
            return users;
        } catch (e) {
            console.error('Auth: Failed to load users', e);
            return [{
                email: 'admin@kronos.pro',
                name: 'Demo Admin',
                password: 'admin123',
                registeredAt: '2026-01-01T00:00:00.000Z',
                isPro: true
            }];
        }
    },

    saveAllUsers(users) {
        try {
            localStorage.setItem('kronos_all_users', JSON.stringify(users));
        } catch (e) {
            console.error('Auth: Failed to save users', e);
        }
    }
};
