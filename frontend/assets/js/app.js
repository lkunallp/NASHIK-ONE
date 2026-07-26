/**
 * Nashik One - Core Application JS
 * Handles component injection, theme toggling, and global UI events.
 */

class App {
  constructor() {
    this.initTheme();
    this.initComponents().then(() => {
      this.initSidebar();
      this.initThemeToggle();
      this.dispatchEvent('app:ready');
    });
  }

  // --- Theme Management ---
  initTheme() {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
      document.body.setAttribute('data-theme', 'dark');
    } else {
      document.body.removeAttribute('data-theme');
    }
  }

  initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;
    
    toggleBtn.addEventListener('click', () => {
      const isDark = document.body.hasAttribute('data-theme');
      if (isDark) {
        document.body.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
      } else {
        document.body.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
      }
    });
  }

  // --- Component Injection ---
  async loadComponent(el, path) {
    try {
      const response = await fetch(path);
      if (response.ok) {
        const html = await response.text();
        el.outerHTML = html;
      }
    } catch (err) {
      console.error(`Failed to load component ${path}`, err);
    }
  }

  async initComponents() {
    let elements = Array.from(document.querySelectorAll('[data-component]'));
    
    // Process components recursively to allow nested components
    while (elements.length > 0) {
       const promises = elements.map(el => {
          const componentName = el.getAttribute('data-component');
          return this.loadComponent(el, `/components/${componentName}.html`);
       });
       await Promise.all(promises);
       elements = Array.from(document.querySelectorAll('[data-component]'));
    }
  }

  // --- UI Interactivity ---
  initSidebar() {
    const toggleBtn = document.getElementById('sidebar-toggle');
    const closeBtn = document.getElementById('sidebar-close');
    const sidebar = document.getElementById('app-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    
    if (!sidebar || !toggleBtn) return;
    
    const openSidebar = () => {
      sidebar.classList.add('open');
      if (overlay) overlay.classList.add('active');
    };
    
    const closeSidebar = () => {
      sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    };
    
    toggleBtn.addEventListener('click', openSidebar);
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    if (overlay) overlay.addEventListener('click', closeSidebar);
  }
  
  dispatchEvent(name, detail = {}) {
    const event = new CustomEvent(name, { detail });
    document.dispatchEvent(event);
  }
  
  // --- Toast API ---
  showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    const template = document.getElementById('toast-template');
    if (!container || !template) return;
    
    const clone = template.content.cloneNode(true);
    const toastEl = clone.querySelector('.toast');
    
    clone.querySelector('.toast-title').textContent = title;
    clone.querySelector('.toast-message').textContent = message;
    
    const icon = clone.querySelector('.toast-icon');
    if (type === 'success') {
      icon.className = 'toast-icon fas fa-check-circle text-success mt-1';
      toastEl.style.borderLeftColor = 'var(--success)';
    } else if (type === 'error') {
      icon.className = 'toast-icon fas fa-exclamation-circle text-danger mt-1';
      toastEl.style.borderLeftColor = 'var(--danger)';
    }
    
    const closeBtn = clone.querySelector('.toast-close');
    container.appendChild(clone);
    
    const actualEl = container.lastElementChild;
    closeBtn.addEventListener('click', () => {
      actualEl.style.opacity = '0';
      setTimeout(() => actualEl.remove(), 300);
    });
    
    setTimeout(() => {
      if (actualEl.parentElement) {
        actualEl.style.opacity = '0';
        setTimeout(() => actualEl.remove(), 300);
      }
    }, 5000);
  }
}

// Initialize on DOM Load
document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
