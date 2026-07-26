document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const btn = document.getElementById('login-btn');
      
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
      
      try {
        const user = await window.api.login(email, password);
        window.app.showToast('Success', 'Logged in successfully', 'success');
        
        // Save mock session
        localStorage.setItem('user', JSON.stringify(user));
        
        setTimeout(() => {
          if (user.role === 'admin') window.location.href = '/admin.html';
          else window.location.href = '/dashboard.html';
        }, 1000);
      } catch (err) {
        window.app.showToast('Error', err.message, 'error');
        btn.disabled = false;
        btn.innerText = 'Sign In';
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('register-btn');
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';
      
      // Mock registration success
      setTimeout(() => {
        window.app.showToast('Success', 'Registration successful. Please login.', 'success');
        setTimeout(() => {
          window.location.href = '/login.html';
        }, 1500);
      }, 1000);
    });
  }
});
