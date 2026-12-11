/**
 * Nashik One — Authentication Controller
 * Handles Login, Registration, Forgot Password, Password Visibility, and Role-Aware Redirects.
 */
document.addEventListener('DOMContentLoaded', () => {
  // Password visibility toggles
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePassword);
      if (!target) return;
      const isPwd = target.type === 'password';
      target.type = isPwd ? 'text' : 'password';
      const icon = btn.querySelector('i');
      if (icon) icon.className = isPwd ? 'fas fa-eye-slash' : 'fas fa-eye';
    });
  });

  // Login Form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const params = new URLSearchParams(window.location.search);
    const errBoxInitial = document.getElementById('login-error');
    if (params.get('expired') === '1' && errBoxInitial) {
      errBoxInitial.textContent = 'Your session expired. Please sign in again.';
      errBoxInitial.style.display = 'block';
    }

    function resolveSafeRedirect(role) {
      const raw = params.get('redirect') || '';
      if (/^[a-z0-9\-]+\.html$/i.test(raw) && raw !== 'login.html' && raw !== 'register.html') {
        return raw;
      }
      return window.NASHIK_CONFIG.getHomeForRole(role);
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const errBox = document.getElementById('login-error');
      const btn = document.getElementById('login-btn');

      if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
      if (!email || !password) {
        if (errBox) { errBox.textContent = 'Please enter both email and password.'; errBox.style.display = 'block'; }
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';

      try {
        const user = await window.api.login(email, password);
        window.app.showToast('Signed In', `Welcome back, ${user.fullName || user.name || user.email}`, 'success');
        const target = resolveSafeRedirect(user.role);
        setTimeout(() => { window.location.href = target; }, 600);
      } catch (err) {
        const msg = err && err.message ? err.message : 'Unable to sign in. Check credentials or backend status.';
        if (errBox) { errBox.textContent = msg; errBox.style.display = 'block'; }
        window.app.showToast('Authentication Error', msg, 'error');
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    });

    // Optional Demo Role Preview buttons (no hardcoded backend passwords)
    document.querySelectorAll('[data-demo-role]').forEach((demoBtn) => {
      demoBtn.addEventListener('click', () => {
        const role = demoBtn.dataset.demoRole;
        const users = {
          citizen: { id: 'demo-citizen', fullName: 'Aarav Deshmukh', email: 'citizen@nashik.gov.in', role: 'citizen', ward: 'Ward 12 - Panchavati' },
          department: { id: 'demo-dept', fullName: 'Er. S. Patwardhan', email: 'water.dept@nashik.gov.in', role: 'department', department: 'Water Works & Supply' },
          super_admin: { id: 'demo-admin', fullName: 'Commissioner Admin', email: 'admin@nashik.gov.in', role: 'super_admin' },
        };
        const user = users[role] || users.citizen;
        window.api.setSession(null, user);
        localStorage.setItem('nashik_demo_mode', '1');
        window.app.showToast('Demo Session Active', `Viewing ${role.replace('_', ' ')} portal`, 'info');
        setTimeout(() => {
          window.location.href = window.NASHIK_CONFIG.getHomeForRole(user.role);
        }, 450);
      });
    });
  }

  // Register Form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = document.getElementById('full-name').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone') ? document.getElementById('phone').value.trim() : '';
      const password = document.getElementById('password').value;
      const confirm = document.getElementById('confirm-password').value;
      const errBox = document.getElementById('register-error');
      const btn = document.getElementById('register-btn');

      if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }

      if (fullName.length < 2) {
        if (errBox) { errBox.textContent = 'Full name must be at least 2 characters.'; errBox.style.display = 'block'; }
        return;
      }
      if (password.length < 8) {
        if (errBox) { errBox.textContent = 'Password must be at least 8 characters.'; errBox.style.display = 'block'; }
        return;
      }
      if (password !== confirm) {
        if (errBox) { errBox.textContent = 'Passwords do not match.'; errBox.style.display = 'block'; }
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';

      try {
        await window.api.register({ name: fullName, email, password });
        window.app.showToast('Account Created', 'Registration successful. Please sign in.', 'success');
        setTimeout(() => { window.location.href = 'login.html'; }, 900);
      } catch (err) {
        const msg = err && err.message ? err.message : 'Registration failed. Ensure backend API is running.';
        if (errBox) { errBox.textContent = msg; errBox.style.display = 'block'; }
        window.app.showToast('Registration Error', msg, 'error');
        btn.disabled = false;
        btn.textContent = 'Create Account';
      }
    });
  }

  // Forgot Password Form
  const forgotForm = document.getElementById('forgot-password-form');
  if (forgotForm) {
    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('reset-email').value.trim();
      const statusBox = document.getElementById('forgot-status');
      if (!email || !email.includes('@')) {
        window.app.showToast('Invalid Email', 'Enter a valid email address.', 'error');
        return;
      }
      if (statusBox) {
        statusBox.style.display = 'block';
        statusBox.innerHTML = `<strong>Request Noted (Demo UI):</strong> Password reset email dispatch (<code>/api/v1/auth/forgot-password</code>) is not yet enabled on the backend. Contact your NMC administrator if you need immediate access for <strong>${email}</strong>.`;
      }
      window.app.showToast('Reset Request Logged', 'See notice below for backend status.', 'info');
    });
  }
});
