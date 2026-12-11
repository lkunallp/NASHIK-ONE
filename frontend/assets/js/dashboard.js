/**
 * Nashik One — Citizen Dashboard Controller
 * Uses /api/v1/complaints/stats in Real API mode; DemoStore only when explicitly in Demo Mode.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const statsContainer = document.getElementById('stats-container');
  const activityList = document.getElementById('recent-activity-list');
  const notifList = document.getElementById('recent-notifications-list');
  const chartCanvas = document.getElementById('complaintsChart');
  if (!statsContainer) return;

  const isDemo = window.api && window.api.isDemoMode();
  let stats = { total: 0, pending: 0, in_progress: 0, resolved: 0 };
  let recentItems = [];

  if (isDemo && window.DemoStore) {
    const complaints = window.DemoStore.getComplaints();
    stats = {
      total: complaints.length,
      pending: complaints.filter((c) => c.status === 'pending').length,
      in_progress: complaints.filter((c) => c.status === 'in_progress').length,
      resolved: complaints.filter((c) => c.status === 'resolved').length,
    };
    recentItems = window.DemoStore.getActivityLogs().slice(0, 5).map((l) => ({
      title: l.action,
      meta: `${l.actor} • ${l.time}`,
    }));
  } else if (window.api) {
    statsContainer.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted">Loading live dashboard metrics...</div></div>`;
    try {
      const [statsRes, listRes] = await Promise.all([
        window.api.getComplaintStats(),
        window.api.getComplaints({ page: 1, limit: 5 }),
      ]);
      const s = statsRes?.data?.stats || statsRes?.stats || {};
      stats = {
        total: s.total || 0,
        pending: s.pending || 0,
        in_progress: s.in_progress || 0,
        resolved: s.resolved || 0,
      };
      const items = Array.isArray(listRes?.data) ? listRes.data : [];
      recentItems = items.map((c) => ({
        title: `${c.title} (${String(c.status).replace('_', ' ')})`,
        meta: `${c.ward} • ${new Date(c.createdAt).toLocaleDateString()}`,
      }));
    } catch (err) {
      statsContainer.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to load live complaint stats: ${window.app.escapeHtml(err.message)}</div></div>`;
      return;
    }
  }

  statsContainer.innerHTML = `
    <div class="col-sm-6 col-xl-3">
      <div class="card stat-card">
        <div>
          <div class="text-xs uppercase font-bold text-muted">Total Reports</div>
          <div class="font-bold mt-1" style="font-size:1.75rem;">${stats.total}</div>
        </div>
        <span class="stat-card__icon" style="background:var(--primary-light);color:var(--primary);"><i class="fas fa-folder-open"></i></span>
      </div>
    </div>
    <div class="col-sm-6 col-xl-3">
      <div class="card stat-card">
        <div>
          <div class="text-xs uppercase font-bold text-muted">Pending</div>
          <div class="font-bold mt-1" style="font-size:1.75rem;color:var(--warning);">${stats.pending}</div>
        </div>
        <span class="stat-card__icon" style="background:var(--warning-light);color:var(--warning);"><i class="fas fa-clock"></i></span>
      </div>
    </div>
    <div class="col-sm-6 col-xl-3">
      <div class="card stat-card">
        <div>
          <div class="text-xs uppercase font-bold text-muted">In Progress</div>
          <div class="font-bold mt-1" style="font-size:1.75rem;color:var(--cyan);">${stats.in_progress}</div>
        </div>
        <span class="stat-card__icon" style="background:rgba(8,145,178,0.14);color:var(--cyan);"><i class="fas fa-tools"></i></span>
      </div>
    </div>
    <div class="col-sm-6 col-xl-3">
      <div class="card stat-card">
        <div>
          <div class="text-xs uppercase font-bold text-muted">Resolved</div>
          <div class="font-bold mt-1" style="font-size:1.75rem;color:var(--success);">${stats.resolved}</div>
        </div>
        <span class="stat-card__icon" style="background:var(--success-light);color:var(--success);"><i class="fas fa-check-circle"></i></span>
      </div>
    </div>
  `;

  if (activityList) {
    activityList.innerHTML = recentItems.length
      ? recentItems.map((l) => `
          <div class="pb-2" style="border-bottom: 1px solid var(--border);">
            <div class="text-sm font-medium">${window.app.escapeHtml(l.title)}</div>
            <div class="text-xs text-muted">${window.app.escapeHtml(l.meta)}</div>
          </div>
        `).join('')
      : `<div class="text-sm text-muted">No recent complaint activity yet.</div>`;
  }

  if (notifList) {
    if (isDemo && window.DemoStore) {
      const items = window.DemoStore.getNotifications().slice(0, 3);
      notifList.innerHTML = items.length
        ? items.map((n) => `<div class="text-sm"><strong>${window.app.escapeHtml(n.title)}:</strong> ${window.app.escapeHtml(n.message)}</div>`).join('')
        : `<div class="text-sm text-muted">No recent notifications.</div>`;
    } else if (window.api) {
      try {
        const nRes = await window.api.getNotifications({ page: 1, limit: 3 });
        const items = Array.isArray(nRes?.data) ? nRes.data : [];
        notifList.innerHTML = items.length
          ? items.map((n) => {
              const targetId = n.complaintId || n.referenceId;
              return `
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-2" style="border-bottom:1px solid var(--border);">
                  <div>
                    <span class="badge ${n.isRead ? 'badge-neutral' : 'badge-primary'}">${n.isRead ? 'Read' : 'Unread'}</span>
                    <strong class="text-sm">${window.app.escapeHtml(n.title)}</strong>
                    <div class="text-xs text-muted">${window.app.escapeHtml(n.message)}</div>
                  </div>
                  ${targetId ? `<a href="complaint-details.html?id=${encodeURIComponent(targetId)}" class="btn btn-outline btn-sm">Open</a>` : ''}
                </div>
              `;
            }).join('')
          : `<div class="text-sm text-muted">No notifications yet.</div>`;
      } catch {
        notifList.innerHTML = `<div class="text-sm text-muted">Notifications unavailable.</div>`;
      }
    }
  }

  if (chartCanvas && typeof Chart !== 'undefined') {
    new Chart(chartCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Pending', 'In Progress', 'Resolved'],
        datasets: [{
          label: isDemo ? 'Complaints (Demo)' : 'Complaints',
          data: [stats.pending, stats.in_progress, stats.resolved],
          backgroundColor: ['#F59E0B', '#0891B2', '#16A34A'],
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
      },
    });
  }
});
