/**
 * Nashik One — Core Application Shell & UI Utilities
 * Handles component injection, session-aware navbar/sidebar, theme toggling, toasts & modals.
 */
(function (global) {
  'use strict';

  const PLACEHOLDER_MAP = {
    'navbar-placeholder': 'navbar',
    'sidebar-placeholder': 'sidebar',
    'footer-placeholder': 'footer',
    'toast-placeholder': 'toast',
    'loader-placeholder': 'loader',
  };

  class App {
    constructor() {
      this.initTheme();
      this.enforcePageGuard();
      this.readyPromise = this.initComponents().then(() => {
        this.hydrateSessionUI();
        this.initSidebar();
        this.initThemeToggle();
        this.ensureModalRoot();
        this.dispatchEvent('app:ready');
      });
    }

    enforcePageGuard() {
      const page = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase();
      const protectedPages = [
        'dashboard.html',
        'complaints.html',
        'new-complaint.html',
        'complaint-details.html',
        'department-dashboard.html',
        'admin.html',
        'profile.html',
        'notifications.html',
        'settings.html',
      ];
      if (!protectedPages.includes(page)) return;

      const user = global.api && global.api.getStoredUser();
      const hasToken = !!(global.api && global.api.getAccessToken());
      const isDemo = localStorage.getItem('nashik_demo_mode') === '1';

      if (!user || (!hasToken && !isDemo)) {
        global.location.replace(`login.html?redirect=${encodeURIComponent(page)}`);
        return;
      }

      const role = String(user.role || 'citizen').toLowerCase();
      if (page === 'admin.html' && role !== 'super_admin' && role !== 'admin') {
        global.location.replace(global.NASHIK_CONFIG.getHomeForRole(role));
        return;
      }
      if (
        page === 'department-dashboard.html' &&
        !['department', 'department_operator', 'department_admin', 'staff', 'admin', 'super_admin'].includes(role)
      ) {
        global.location.replace(global.NASHIK_CONFIG.getHomeForRole(role));
        return;
      }

      // If real JWT exists, verify /api/v1/auth/me in background (handles expired sessions)
      if (hasToken && global.api) {
        global.api.getMe().then((freshUser) => {
          if (freshUser && freshUser.email) {
            global.api.setSession(null, freshUser);
          }
        }).catch((err) => {
          if (err && err.status === 401) {
            global.api.clearSession();
            global.location.replace(`login.html?expired=1&redirect=${encodeURIComponent(page)}`);
          }
        });
      }
    }

    initTheme() {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
      } else {
        document.body.removeAttribute('data-theme');
      }
    }

    initThemeToggle() {
      document.querySelectorAll('#theme-toggle, [data-theme-toggle]').forEach((btn) => {
        if (btn.dataset.bound === '1') return;
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          const isDark = document.body.hasAttribute('data-theme');
          if (isDark) {
            document.body.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
          } else {
            document.body.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
          }
          this.syncThemeIcons();
        });
      });
      this.syncThemeIcons();
    }

    syncThemeIcons() {
      const isDark = document.body.hasAttribute('data-theme');
      document.querySelectorAll('#theme-toggle i, [data-theme-toggle] i').forEach((icon) => {
        icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
      });
    }

    async loadComponent(el, path) {
      try {
        const response = await fetch(path);
        if (response.ok) {
          el.outerHTML = await response.text();
        }
      } catch (err) {
        console.error(`Failed to load component ${path}`, err);
      }
    }

    async initComponents() {
      Object.entries(PLACEHOLDER_MAP).forEach(([id, comp]) => {
        const el = document.getElementById(id);
        if (el && !el.hasAttribute('data-component')) {
          el.setAttribute('data-component', comp);
        }
      });

      let elements = Array.from(document.querySelectorAll('[data-component]'));
      while (elements.length > 0) {
        const promises = elements.map((el) => {
          const name = el.getAttribute('data-component');
          return this.loadComponent(el, `components/${name}.html`);
        });
        await Promise.all(promises);
        elements = Array.from(document.querySelectorAll('[data-component]'));
      }
    }

    hydrateSessionUI() {
      const user = global.api && global.api.getStoredUser();
      const role = (user && user.role ? String(user.role) : 'citizen').toLowerCase();
      const displayName = (user && (user.fullName || user.full_name || user.name || user.email)) || 'Guest Citizen';

      const nameEl = document.getElementById('nav-user-name');
      const roleEl = document.getElementById('nav-user-role');
      const avatarEl = document.getElementById('nav-user-avatar');
      if (nameEl) nameEl.textContent = displayName;
      if (roleEl) roleEl.textContent = role.replace('_', ' ');
      if (avatarEl) {
        const parts = displayName.trim().split(/\s+/);
        avatarEl.textContent = ((parts[0]?.[0] || 'N') + (parts[1]?.[0] || '')).toUpperCase();
      }

      // Notification badge count
      this.refreshNotificationBadge();

      // Role-aware sidebar links
      const sidebarNav = document.getElementById('sidebar-nav-links');
      if (sidebarNav) {
        const current = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        const links = this.getSidebarLinksForRole(role);
        sidebarNav.innerHTML = links.map((item) => {
          if (item.divider) {
            return `<hr class="my-2" style="border-color: rgba(148,163,184,0.2); width:100%;"><span class="text-xs font-bold px-3 uppercase" style="color:#94A3B8; letter-spacing:0.06em;">${item.divider}</span>`;
          }
          const isActive = current === item.href;
          return `<a href="${item.href}" class="sidebar-link ${isActive ? 'active' : ''}"><i class="${item.icon}" style="width:20px;"></i><span>${item.label}</span></a>`;
        }).join('');
      }

      // Logout button
      const logoutBtn = document.getElementById('sidebar-logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
          e.preventDefault();
          if (global.api) await global.api.logout();
          this.showToast('Signed Out', 'Your session has been cleared.', 'info');
          setTimeout(() => { global.location.href = 'login.html'; }, 500);
        });
      }
    }

    async refreshNotificationBadge() {
      const badgeEl = document.getElementById('nav-notif-count');
      if (!badgeEl) return;

      if (global.api && !global.api.isDemoMode() && global.api.getAccessToken()) {
        try {
          const res = await global.api.getUnreadNotificationCount();
          const unread = Number(res?.data?.unreadCount || 0);
          badgeEl.textContent = String(unread);
          badgeEl.style.display = unread > 0 ? 'inline-flex' : 'none';
          return;
        } catch {
          // Leave badge hidden if unreachable
        }
      } else if (global.api && global.api.isDemoMode() && global.DemoStore) {
        const unread = global.DemoStore.getNotifications().filter((n) => !n.read).length;
        badgeEl.textContent = String(unread);
        badgeEl.style.display = unread > 0 ? 'inline-flex' : 'none';
        return;
      }
      badgeEl.style.display = 'none';
    }

    getSidebarLinksForRole(role) {
      const common = [
        { divider: 'Smart City' },
        { href: 'services.html', icon: 'fas fa-city', label: 'City Services' },
        { href: 'notifications.html', icon: 'fas fa-bell', label: 'Notifications' },
        { divider: 'Account' },
        { href: 'profile.html', icon: 'fas fa-user', label: 'Profile' },
        { href: 'settings.html', icon: 'fas fa-cog', label: 'Settings' },
      ];

      if (role === 'super_admin' || role === 'admin') {
        return [
          { href: 'admin.html', icon: 'fas fa-shield-alt', label: 'Admin Console' },
          { href: 'department-dashboard.html', icon: 'fas fa-building', label: 'Dept. Queue' },
          { href: 'complaints.html', icon: 'fas fa-list-alt', label: 'All Complaints' },
          ...common,
        ];
      }
      if (['department', 'department_operator', 'department_admin', 'staff'].includes(role)) {
        return [
          { href: 'department-dashboard.html', icon: 'fas fa-building', label: 'Department Desk' },
          { href: 'complaints.html', icon: 'fas fa-tasks', label: 'Assigned Queue' },
          ...common,
        ];
      }
      return [
        { href: 'dashboard.html', icon: 'fas fa-home', label: 'Citizen Dashboard' },
        { href: 'complaints.html', icon: 'fas fa-list-alt', label: 'My Complaints' },
        { href: 'new-complaint.html', icon: 'fas fa-plus-circle', label: 'New Complaint' },
        ...common,
      ];
    }

    initSidebar() {
      // Sticky public header scroll transition
      const civicHeader = document.querySelector('.civic-header');
      if (civicHeader) {
        const onScroll = () => civicHeader.classList.toggle('is-scrolled', window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
      }

      // Language selector persistence
      const langSelect = document.getElementById('lang-select');
      if (langSelect) {
        const savedLang = localStorage.getItem('nashik_lang') || 'en';
        langSelect.value = savedLang;
        langSelect.addEventListener('change', () => {
          localStorage.setItem('nashik_lang', langSelect.value);
          this.showToast('Language Updated', `Preference set to ${langSelect.options[langSelect.selectedIndex].text}.`, 'info');
        });
      }

      const publicToggle = document.getElementById('public-mobile-toggle');
      const publicMenu = document.getElementById('public-mobile-menu');
      if (publicToggle && publicMenu) {
        publicToggle.addEventListener('click', () => {
          const isOpen = publicMenu.style.display === 'block';
          publicMenu.style.display = isOpen ? 'none' : 'block';
          publicToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        });
      }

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

    ensureModalRoot() {
      if (document.getElementById('app-modal-backdrop')) return;
      const backdrop = document.createElement('div');
      backdrop.id = 'app-modal-backdrop';
      backdrop.className = 'modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.innerHTML = `
        <div class="modal-dialog">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h4 id="app-modal-title" class="m-0">Dialog</h4>
            <button type="button" id="app-modal-close" class="btn btn-outline btn-sm" aria-label="Close"><i class="fas fa-times"></i></button>
          </div>
          <div id="app-modal-body"></div>
        </div>
      `;
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this.closeModal();
      });
      document.getElementById('app-modal-close').addEventListener('click', () => this.closeModal());
    }

    openModal(title, htmlContent) {
      this.ensureModalRoot();
      document.getElementById('app-modal-title').textContent = title;
      document.getElementById('app-modal-body').innerHTML = htmlContent;
      document.getElementById('app-modal-backdrop').classList.add('open');
    }

    closeModal() {
      const el = document.getElementById('app-modal-backdrop');
      if (el) el.classList.remove('open');
    }

    confirmDialog(title, message, onConfirm) {
      this.openModal(title, `
        <p class="text-muted mb-4">${message}</p>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline" id="confirm-cancel-btn">Cancel</button>
          <button type="button" class="btn btn-primary" id="confirm-ok-btn">Confirm</button>
        </div>
      `);
      document.getElementById('confirm-cancel-btn').addEventListener('click', () => this.closeModal());
      document.getElementById('confirm-ok-btn').addEventListener('click', () => {
        this.closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      });
    }

    escapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    showToast(title, message, type = 'info') {
      let container = document.getElementById('toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
      }
      const toast = document.createElement('div');
      toast.className = `toast-item toast-item--${type}`;
      toast.innerHTML = `<div class="font-bold text-sm mb-1">${title}</div><div class="text-xs text-muted">${message}</div>`;
      container.appendChild(toast);
      setTimeout(() => { toast.remove(); }, 3800);
    }

    dispatchEvent(name, detail = {}) {
      document.dispatchEvent(new CustomEvent(name, { detail }));
    }
  }

  global.app = new App();
})(window);
