/**
 * Nashik One — Notifications & Preferences Controller
 * Uses /api/v1/notifications in Live API mode; DemoStore only when explicitly in Demo Mode.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('notifications-list');
  if (!root) return;

  const isDemo = window.api && window.api.isDemoMode();
  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));

  const markAllBtn = document.getElementById('mark-all-read');
  const filterSelect = document.getElementById('notif-filter-select');
  const paginationWrap = document.getElementById('notif-pagination');
  const prefsWrap = document.getElementById('notif-preferences-card');

  let page = 1;
  const limit = 10;

  async function renderList() {
    const filterVal = filterSelect ? filterSelect.value : 'all';

    if (isDemo && window.DemoStore) {
      let items = window.DemoStore.getNotifications();
      if (filterVal === 'unread') items = items.filter((n) => !n.read);
      if (items.length === 0) {
        root.innerHTML = `<div class="card text-center py-4 text-muted">No notifications to display.</div>`;
      } else {
        root.innerHTML = items.map((n) => `
          <div class="card d-flex justify-content-between align-items-start gap-3">
            <div>
              <div class="d-flex align-items-center gap-2 mb-1">
                <span class="badge ${n.read ? 'badge-neutral' : 'badge-primary'}">${n.read ? 'Read' : 'Unread'}</span>
                <strong>${esc(n.title)}</strong>
              </div>
              <p class="text-sm text-muted m-0">${esc(n.message)}</p>
            </div>
            <span class="text-xs text-muted">${esc(n.time)}</span>
          </div>
        `).join('');
      }
      if (paginationWrap) paginationWrap.innerHTML = '';
      if (prefsWrap) prefsWrap.style.display = 'none';
      return;
    }

    root.innerHTML = `<div class="card text-center py-4 text-muted"><i class="fas fa-spinner fa-spin"></i> Loading notifications...</div>`;
    try {
      const res = await window.api.getNotifications({
        page,
        limit,
        unreadOnly: filterVal === 'unread',
        type: filterVal !== 'all' && filterVal !== 'unread' ? filterVal : undefined,
      });
      const items = Array.isArray(res?.data) ? res.data : [];
      const pg = res?.meta?.pagination || { page: 1, totalPages: 1, total: items.length };

      if (items.length === 0) {
        root.innerHTML = `<div class="card text-center py-4 text-muted">No notifications found.</div>`;
      } else {
        root.innerHTML = items.map((n) => {
          const targetId = n.complaintId || n.referenceId;
          const typeBadge =
            n.type === 'system' ? 'badge-warning' : n.type === 'announcement' ? 'badge-info' : 'badge-primary';
          return `
            <div class="card d-flex flex-wrap justify-content-between align-items-start gap-3">
              <div style="flex:1;min-width:220px;">
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="badge ${n.isRead ? 'badge-neutral' : 'badge-primary'}">${n.isRead ? 'Read' : 'Unread'}</span>
                  <span class="badge ${typeBadge} text-uppercase">${esc(n.type)}</span>
                  <strong>${esc(n.title)}</strong>
                </div>
                <p class="text-sm text-muted mb-2">${esc(n.message)}</p>
                <div class="d-flex flex-wrap gap-2 align-items-center">
                  ${targetId ? `<a href="complaint-details.html?id=${encodeURIComponent(targetId)}" class="btn btn-outline btn-sm">View Complaint</a>` : ''}
                  ${!n.isRead ? `<button type="button" class="btn btn-primary btn-sm" data-mark-read="${esc(n.id)}">Mark Read</button>` : ''}
                </div>
              </div>
              <span class="text-xs text-muted">${esc(new Date(n.createdAt).toLocaleString())}</span>
            </div>
          `;
        }).join('');

        root.querySelectorAll('[data-mark-read]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await window.api.markNotificationRead(btn.dataset.markRead);
              if (window.app) await window.app.refreshNotificationBadge();
              renderList();
            } catch (err) {
              if (window.app) window.app.showToast('Error', err.message || 'Could not mark read.', 'error');
            }
          });
        });
      }

      if (paginationWrap) {
        paginationWrap.innerHTML = `
          <span class="text-xs text-muted">Page ${pg.page} of ${pg.totalPages} (${pg.total} total)</span>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-outline btn-sm" id="notif-prev" ${pg.page <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" class="btn btn-outline btn-sm" id="notif-next" ${pg.page >= pg.totalPages ? 'disabled' : ''}>Next</button>
          </div>
        `;
        document.getElementById('notif-prev').addEventListener('click', () => {
          if (page > 1) { page -= 1; renderList(); }
        });
        document.getElementById('notif-next').addEventListener('click', () => {
          if (page < pg.totalPages) { page += 1; renderList(); }
        });
      }
    } catch (err) {
      root.innerHTML = `<div class="card text-center py-4 text-danger">Unable to load notifications: ${esc(err.message)}</div>`;
    }
  }

  async function renderPreferences() {
    if (!prefsWrap || isDemo || !window.api) return;
    try {
      const res = await window.api.getNotificationPreferences();
      const prefs = res?.data?.preferences;
      if (!prefs) return;
      prefsWrap.innerHTML = `
        <h4 class="mb-2">Notification Preferences</h4>
        <p class="text-xs text-muted mb-3">Critical AI safety alerts remain enabled in-app for operational safety. Email delivery: <strong>${prefs.emailService?.configured ? 'Configured' : 'Disabled / Unconfigured'}</strong>.</p>
        <form id="notif-prefs-form" class="d-flex flex-wrap gap-3 align-items-center">
          <label class="d-flex align-items-center gap-2 text-sm"><input type="checkbox" id="pref-complaint" ${prefs.complaintUpdates ? 'checked' : ''} /> Complaint Updates</label>
          <label class="d-flex align-items-center gap-2 text-sm"><input type="checkbox" id="pref-assign" ${prefs.assignmentAlerts ? 'checked' : ''} /> Assignment Alerts</label>
          <label class="d-flex align-items-center gap-2 text-sm"><input type="checkbox" id="pref-inapp" ${prefs.inAppEnabled ? 'checked' : ''} /> In-App Notifications</label>
          <label class="d-flex align-items-center gap-2 text-sm"><input type="checkbox" id="pref-email" ${prefs.emailEnabled ? 'checked' : ''} /> Email Alerts</label>
          <button type="submit" class="btn btn-outline btn-sm">Save Preferences</button>
        </form>
      `;
      document.getElementById('notif-prefs-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await window.api.updateNotificationPreferences({
            complaintUpdates: document.getElementById('pref-complaint').checked,
            assignmentAlerts: document.getElementById('pref-assign').checked,
            inAppEnabled: document.getElementById('pref-inapp').checked,
            emailEnabled: document.getElementById('pref-email').checked,
          });
          if (window.app) window.app.showToast('Preferences Saved', 'Your notification settings were updated.', 'success');
        } catch (err) {
          if (window.app) window.app.showToast('Save Failed', err.message || 'Unable to save preferences.', 'error');
        }
      });
    } catch {
      prefsWrap.style.display = 'none';
    }
  }

  if (markAllBtn) {
    markAllBtn.addEventListener('click', async () => {
      if (isDemo && window.DemoStore) {
        window.DemoStore.markAllNotificationsRead();
        if (window.app) {
          await window.app.refreshNotificationBadge();
          window.app.showToast('Cleared', 'All notifications marked as read.', 'success');
        }
        renderList();
        return;
      }
      try {
        await window.api.markAllNotificationsRead();
        if (window.app) {
          await window.app.refreshNotificationBadge();
          window.app.showToast('Cleared', 'All notifications marked as read.', 'success');
        }
        renderList();
      } catch (err) {
        if (window.app) window.app.showToast('Error', err.message || 'Unable to mark all read.', 'error');
      }
    });
  }

  if (filterSelect) {
    filterSelect.addEventListener('change', () => {
      page = 1;
      renderList();
    });
  }

  await Promise.all([renderList(), renderPreferences()]);
});
