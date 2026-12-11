/**
 * Nashik One — Smart City Administration Control Centre
 * Implements all 9 Admin modules with Live API support & explicit Demo Mode separation.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('admin-section-body');
  if (!root) return;

  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));
  const isDemo = window.api && window.api.isDemoMode();

  const titleEl = document.getElementById('admin-page-title');
  const crumbEl = document.getElementById('admin-breadcrumb');
  const healthEl = document.getElementById('admin-backend-health');
  const globalSearchEl = document.getElementById('admin-global-search');
  const navBtns = document.querySelectorAll('[data-admin-section]');

  const SECTION_META = {
    overview: 'Overview Dashboard',
    complaints: 'Complaint Management',
    departments: 'Department Management',
    users: 'User Governance',
    wards: 'Ward Management',
    analytics: 'City Analytics',
    emergency: 'Emergency Reports',
    activity: 'System Activity',
    settings: 'System Settings',
  };

  let activeSection = 'overview';
  let backendStatus = { ok: false, env: 'offline' };
  let liveOverview = null;
  let liveComplaints = null;
  let liveDepartments = null;
  let liveUsers = null;
  let liveActivity = null;
  let compPage = 1;
  let compFilters = { status: 'all', severity: 'all', dept: 'all', ward: 'all', search: '' };
  let userSearch = '';
  let userRoleFilter = 'all';

  async function refreshHealth() {
    if (!window.api) return;
    try {
      const h = await window.api.checkHealth();
      backendStatus = { ok: true, env: (h.data && h.data.environment) || 'dev' };
      if (healthEl) {
        healthEl.innerHTML = `<span class="badge badge-success"><i class="fas fa-check-circle"></i> API Online (${esc(backendStatus.env)}) &bull; ${isDemo ? 'Demo' : 'Live'}</span>`;
      }
    } catch {
      backendStatus = { ok: false, env: 'offline' };
      if (healthEl) {
        healthEl.innerHTML = `<span class="badge badge-warning"><i class="fas fa-exclamation-triangle"></i> ${isDemo ? 'Demo Data Mode' : 'API Unreachable'}</span>`;
      }
    }
  }

  async function getOverviewData() {
    if (isDemo) return null;
    if (liveOverview) return liveOverview;
    try {
      const res = await window.api.getAdminOverview();
      liveOverview = res?.data?.overview || null;
      return liveOverview;
    } catch {
      return null;
    }
  }

  async function getComplaintsData() {
    if (isDemo && window.DemoStore) return window.DemoStore.getComplaints();
    if (liveComplaints !== null) return liveComplaints;
    if (!window.api) return [];
    try {
      const listRes = await window.api.getAdminComplaints({ limit: 100 });
      liveComplaints = Array.isArray(listRes?.data) ? listRes.data : [];
      return liveComplaints;
    } catch {
      return null;
    }
  }

  async function getDepartmentsData(force = false) {
    if (isDemo && window.DemoStore) return window.DemoStore.getDepartments();
    if (liveDepartments !== null && !force) return liveDepartments;
    if (!window.api) return [];
    try {
      const res = await window.api.getAdminDepartments();
      liveDepartments = Array.isArray(res?.data?.departments) ? res.data.departments : [];
      return liveDepartments;
    } catch {
      return [];
    }
  }

  async function getUsersData(force = false) {
    if (isDemo && window.DemoStore) return window.DemoStore.getUsers();
    if (liveUsers !== null && !force) return liveUsers;
    if (!window.api) return [];
    try {
      const res = await window.api.getAdminUsers({
        limit: 100,
        role: userRoleFilter,
        search: userSearch,
      });
      liveUsers = Array.isArray(res?.data) ? res.data : [];
      return liveUsers;
    } catch {
      return [];
    }
  }

  async function getActivityData(force = false) {
    if (isDemo && window.DemoStore) return window.DemoStore.getActivityLogs();
    if (liveActivity !== null && !force) return liveActivity;
    if (!window.api) return [];
    try {
      const res = await window.api.getAdminActivity({ limit: 30 });
      liveActivity = Array.isArray(res?.data) ? res.data : [];
      return liveActivity;
    } catch {
      return [];
    }
  }

  function renderCssBars(items, colorVar = 'var(--secondary)') {
    const max = Math.max(1, ...items.map((i) => i.value));
    return items.map((i) => `
      <div class="css-bar-row">
        <div class="css-bar-label">${esc(i.label)}</div>
        <div class="css-bar-track"><div class="css-bar-fill" style="width:${Math.round((i.value / max) * 100)}%;background:${i.color || colorVar};"></div></div>
        <div class="text-xs font-bold" style="width:36px;text-align:right;">${i.value}</div>
      </div>
    `).join('');
  }

  async function renderSection() {
    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.adminSection === activeSection));
    const label = SECTION_META[activeSection] || 'Overview';
    if (titleEl) titleEl.textContent = label;
    if (crumbEl) crumbEl.textContent = `Admin / ${label}`;

    // 1. OVERVIEW
    if (activeSection === 'overview') {
      const [overview, complaints, depts, activity] = await Promise.all([
        getOverviewData(),
        getComplaintsData(),
        getDepartmentsData(),
        getActivityData(),
      ]);
      const list = Array.isArray(complaints) ? complaints : [];
      const total = overview?.totalComplaints ?? list.length;
      const pending = overview?.complaintsByStatus?.pending ?? list.filter((c) => c.status === 'pending').length;
      const inProg = overview?.complaintsByStatus?.in_progress ?? list.filter((c) => c.status === 'in_progress').length;
      const resolved = overview?.complaintsByStatus?.resolved ?? list.filter((c) => c.status === 'resolved').length;
      const citizensCount = overview
        ? (overview.usersByRole?.citizen || 0) + (overview.usersByRole?.tourist || 0)
        : (isDemo && window.DemoStore ? window.DemoStore.getUsers().filter((u) => u.role === 'citizen').length : 0);
      const deptCount = overview?.totalDepartments ?? depts.length;

      root.innerHTML = `
        ${!isDemo && complaints === null && !overview ? `<div class="demo-banner"><span><i class="fas fa-exclamation-triangle"></i> <strong>Backend API Unreachable:</strong> Live admin records could not be loaded from <code>${esc(window.NASHIK_CONFIG.API_BASE_URL)}</code>.</span></div>` : ''}
        <div class="row g-3 mb-4">
          <div class="col-sm-6 col-xl-2"><div class="card"><div class="text-xs text-muted uppercase font-bold">Total Complaints</div><div class="font-bold mt-1" style="font-size:1.55rem;">${total}</div></div></div>
          <div class="col-sm-6 col-xl-2"><div class="card"><div class="text-xs text-muted uppercase font-bold">Pending</div><div class="font-bold mt-1" style="font-size:1.55rem;color:var(--warning);">${pending}</div></div></div>
          <div class="col-sm-6 col-xl-2"><div class="card"><div class="text-xs text-muted uppercase font-bold">In Progress</div><div class="font-bold mt-1" style="font-size:1.55rem;color:var(--cyan);">${inProg}</div></div></div>
          <div class="col-sm-6 col-xl-2"><div class="card"><div class="text-xs text-muted uppercase font-bold">Resolved</div><div class="font-bold mt-1" style="font-size:1.55rem;color:var(--success);">${resolved}</div></div></div>
          <div class="col-sm-6 col-xl-2"><div class="card"><div class="text-xs text-muted uppercase font-bold">Citizens &amp; Tourists</div><div class="font-bold mt-1" style="font-size:1.55rem;">${citizensCount}</div></div></div>
          <div class="col-sm-6 col-xl-2"><div class="card"><div class="text-xs text-muted uppercase font-bold">Departments</div><div class="font-bold mt-1" style="font-size:1.55rem;">${deptCount}</div></div></div>
        </div>
        <div class="row g-4">
          <div class="col-lg-7">
            <div class="card h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h4 class="m-0">Status Distribution</h4>
                <button type="button" class="btn btn-outline btn-sm" id="ov-go-complaints">Manage All</button>
              </div>
              ${renderCssBars([
                { label: 'Pending', value: pending, color: '#D99B36' },
                { label: 'In Progress', value: inProg, color: '#087E83' },
                { label: 'Resolved', value: resolved, color: '#16A34A' },
              ])}
            </div>
          </div>
          <div class="col-lg-5">
            <div class="card h-100">
              <h4 class="mb-3">Recent Activity</h4>
              ${activity.length === 0 ? '<p class="text-sm text-muted m-0">No recent activity recorded.</p>' : activity.slice(0, 4).map((l) => `
                <div class="pb-2 mb-2" style="border-bottom:1px solid var(--border);">
                  <div class="text-sm font-medium">${esc(l.message || l.action || l.eventType)}</div>
                  <div class="text-xs text-muted">${esc(l.actorName || l.actor || 'System')} &bull; ${esc(l.createdAt ? new Date(l.createdAt).toLocaleString() : (l.time || ''))}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      document.getElementById('ov-go-complaints').addEventListener('click', () => { activeSection = 'complaints'; renderSection(); });
      return;
    }

    // 2. COMPLAINT MANAGEMENT
    if (activeSection === 'complaints') {
      const [complaints, depts] = await Promise.all([getComplaintsData(), getDepartmentsData()]);
      if (complaints === null) {
        root.innerHTML = `<div class="card text-center py-5 text-danger"><h4>Live Complaints Unavailable</h4><p class="text-sm text-muted">Start the backend API or switch to Demo Mode to inspect complaints.</p></div>`;
        return;
      }
      const wards = Array.from(new Set(complaints.map((c) => c.ward).filter(Boolean)));
      const filtered = complaints.filter((c) => {
        const dName = c.departmentName || c.department || 'Unassigned';
        const q = compFilters.search.toLowerCase();
        const matchQ = !q || `${c.id} ${c.title} ${c.category} ${c.ward} ${dName}`.toLowerCase().includes(q);
        const matchSt = compFilters.status === 'all' || c.status === compFilters.status;
        const matchSev = compFilters.severity === 'all' || (c.severity || 'medium') === compFilters.severity;
        const matchDept = compFilters.dept === 'all' || dName === compFilters.dept;
        const matchWard = compFilters.ward === 'all' || c.ward === compFilters.ward;
        return matchQ && matchSt && matchSev && matchDept && matchWard;
      });

      const pageSize = 6;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (compPage > totalPages) compPage = totalPages;
      const slice = filtered.slice((compPage - 1) * pageSize, compPage * pageSize);

      root.innerHTML = `
        <div class="card mb-3">
          <div class="row g-2">
            <div class="col-md-3"><input type="search" id="cf-search" class="form-control" value="${esc(compFilters.search)}" placeholder="Search ID, title, ward..." /></div>
            <div class="col-md-2"><select id="cf-status" class="form-control"><option value="all">All Status</option><option value="pending">Pending</option><option value="in_progress">In Progress</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option><option value="closed">Closed</option></select></div>
            <div class="col-md-2"><select id="cf-severity" class="form-control"><option value="all">All Severity</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></div>
            <div class="col-md-3"><select id="cf-dept" class="form-control"><option value="all">All Departments</option>${depts.map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('')}</select></div>
            <div class="col-md-2"><select id="cf-ward" class="form-control"><option value="all">All Wards</option>${wards.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join('')}</select></div>
          </div>
        </div>
        <div class="card p-0 overflow-hidden">
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Ref</th><th>Subject / Category</th><th>Ward</th><th>Department</th><th>Severity</th><th>Priority</th><th>Officer</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                ${slice.length === 0 ? `<tr><td colspan="10" class="text-center py-4 text-muted">No matching complaints.</td></tr>` : slice.map((c) => `
                  <tr>
                    <td><strong>${esc(String(c.id).slice(0, 14))}</strong></td>
                    <td><div class="font-medium">${esc(c.title)}</div><div class="text-xs text-muted">${esc(c.category)}</div></td>
                    <td class="text-xs">${esc(c.ward || '-')}</td>
                    <td class="text-xs">${esc(c.departmentName || c.department || 'Unassigned')}</td>
                    <td><span class="badge ${c.severity === 'critical' || c.severity === 'high' ? 'badge-danger' : 'badge-warning'} text-uppercase">${esc(c.severity || 'medium')}</span></td>
                    <td class="text-xs text-uppercase">${esc(c.priority || 'medium')}</td>
                    <td class="text-xs">${esc(c.assignedToId ? String(c.assignedToId).slice(0, 8) : 'Unassigned')}</td>
                    <td><span class="badge ${c.status === 'resolved' ? 'badge-success' : c.status === 'in_progress' ? 'badge-info' : 'badge-warning'} text-uppercase">${esc(String(c.status).replace('_', ' '))}</span></td>
                    <td class="text-xs">${esc(c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '-')}</td>
                    <td><a href="complaint-details.html?id=${encodeURIComponent(c.id)}" class="btn btn-outline btn-sm">Inspect</a></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="p-3 d-flex justify-content-between align-items-center" style="border-top:1px solid var(--border);">
            <span class="text-xs text-muted">Page ${compPage} of ${totalPages} (${filtered.length} records)</span>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-outline btn-sm" id="adm-pg-prev" ${compPage <= 1 ? 'disabled' : ''}>Prev</button>
              <button type="button" class="btn btn-outline btn-sm" id="adm-pg-next" ${compPage >= totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('cf-status').value = compFilters.status;
      document.getElementById('cf-severity').value = compFilters.severity;
      document.getElementById('cf-dept').value = compFilters.dept;
      document.getElementById('cf-ward').value = compFilters.ward;
      document.getElementById('cf-search').addEventListener('input', (e) => { compFilters.search = e.target.value; compPage = 1; renderSection(); });
      document.getElementById('cf-status').addEventListener('change', (e) => { compFilters.status = e.target.value; compPage = 1; renderSection(); });
      document.getElementById('cf-severity').addEventListener('change', (e) => { compFilters.severity = e.target.value; compPage = 1; renderSection(); });
      document.getElementById('cf-dept').addEventListener('change', (e) => { compFilters.dept = e.target.value; compPage = 1; renderSection(); });
      document.getElementById('cf-ward').addEventListener('change', (e) => { compFilters.ward = e.target.value; compPage = 1; renderSection(); });
      document.getElementById('adm-pg-prev').addEventListener('click', () => { if (compPage > 1) { compPage--; renderSection(); } });
      document.getElementById('adm-pg-next').addEventListener('click', () => { if (compPage < totalPages) { compPage++; renderSection(); } });
      return;
    }

    // 3. DEPARTMENT MANAGEMENT
    if (activeSection === 'departments') {
      const depts = await getDepartmentsData(true);
      root.innerHTML = `
        <div class="d-flex justify-content-end mb-3"><button type="button" class="btn btn-primary btn-sm" id="add-dept-btn"><i class="fas fa-plus"></i> Add Department</button></div>
        <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="data-table">
          <thead><tr><th>Department</th><th>Head / Admin</th><th>Members</th><th>Total Tickets</th><th>Resolution Rate</th></tr></thead>
          <tbody>${depts.length === 0 ? `<tr><td colspan="5" class="text-center py-4 text-muted">No departments found.</td></tr>` : depts.map((d) => {
            const totalTickets = d.stats ? d.stats.total : (d.activeTickets || 0);
            const rate = d.stats
              ? (d.stats.total > 0 ? Math.round((d.stats.resolved / d.stats.total) * 100) : 0)
              : (d.resolutionRate || 0);
            return `<tr><td class="font-bold">${esc(d.name)}</td><td>${esc(d.headName || d.head || 'Unassigned')}</td><td>${d.memberCount ?? '-'}</td><td>${totalTickets}</td><td><span class="badge badge-success">${rate}%</span></td></tr>`;
          }).join('')}</tbody>
        </table></div></div>
      `;
      document.getElementById('add-dept-btn').addEventListener('click', () => {
        window.app.openModal(isDemo ? 'Add Municipal Department (Demo)' : 'Add Municipal Department', `
          <form id="new-dept-form">
            <div class="form-group"><label class="form-label">Department Name</label><input id="nd-name" class="form-control" required /></div>
            <div class="form-group"><label class="form-label">Description</label><textarea id="nd-desc" class="form-control" rows="2" placeholder="Department mandate..."></textarea></div>
            <button type="submit" class="btn btn-primary btn-sm">Create Department</button>
          </form>
        `);
        document.getElementById('new-dept-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = document.getElementById('nd-name').value.trim();
          const description = document.getElementById('nd-desc').value.trim();
          if (isDemo && window.DemoStore) {
            window.DemoStore.addDepartment({ name, head: 'Demo Head', slaHours: 24 });
            window.app.closeModal();
            window.app.showToast('Department Added (Demo)', 'Department added to local store.', 'success');
            renderSection();
            return;
          }
          try {
            await window.api.createAdminDepartment({ name, description: description || null });
            window.app.closeModal();
            window.app.showToast('Department Created', `${name} added to Supabase.`, 'success');
            liveDepartments = null;
            renderSection();
          } catch (err) {
            window.app.showToast('Create Failed', err.message || 'Unable to create department.', 'error');
          }
        });
      });
      return;
    }

    // 4. USER MANAGEMENT (All 5 Real Roles)
    if (activeSection === 'users') {
      const roles = ['citizen', 'tourist', 'department_operator', 'department_admin', 'super_admin'];
      const users = await getUsersData(true);
      const filteredUsers = users.filter((u) => {
        const matchQ = !userSearch || `${u.name} ${u.email} ${u.ward || ''}`.toLowerCase().includes(userSearch.toLowerCase());
        const matchR = userRoleFilter === 'all' || u.role === userRoleFilter;
        return matchQ && matchR;
      });
      root.innerHTML = `
        <div class="card mb-3"><div class="row g-2">
          <div class="col-md-6"><input type="search" id="usr-search" class="form-control" value="${esc(userSearch)}" placeholder="Search name or email..." /></div>
          <div class="col-md-6"><select id="usr-role" class="form-control"><option value="all">All Roles</option>${roles.map((r) => `<option value="${r}">${r}</option>`).join('')}</select></div>
        </div></div>
        <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified / Unit</th><th>Action</th></tr></thead>
          <tbody>${filteredUsers.length === 0 ? `<tr><td colspan="5" class="text-center py-4 text-muted">No users found.</td></tr>` : filteredUsers.map((u) => `
            <tr>
              <td class="font-medium">${esc(u.name)}</td>
              <td>${esc(u.email)}</td>
              <td><span class="badge badge-primary text-uppercase">${esc(u.role)}</span></td>
              <td>${isDemo ? esc(u.ward) : (u.isVerified ? '<span class="badge badge-success">Verified</span>' : '<span class="badge badge-warning">Unverified</span>')}</td>
              <td>
                ${isDemo
                  ? `<button type="button" class="btn btn-outline btn-sm" data-toggle-user="${esc(u.id)}">${u.status === 'active' ? 'Suspend' : 'Activate'}</button>`
                  : `<div class="d-flex gap-2 align-items-center">
                      <select class="form-control form-control-sm" data-role-select="${esc(u.id)}" style="width:170px;">
                        ${roles.map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                      </select>
                      <button type="button" class="btn btn-outline btn-sm" data-save-role="${esc(u.id)}">Save</button>
                    </div>`}
              </td>
            </tr>`).join('')}</tbody>
        </table></div></div>
      `;
      document.getElementById('usr-role').value = userRoleFilter;
      document.getElementById('usr-search').addEventListener('input', (e) => { userSearch = e.target.value; renderSection(); });
      document.getElementById('usr-role').addEventListener('change', (e) => { userRoleFilter = e.target.value; renderSection(); });
      if (isDemo && window.DemoStore) {
        root.querySelectorAll('[data-toggle-user]').forEach((btn) => {
          btn.addEventListener('click', () => {
            window.app.confirmDialog('Confirm Account Status Change', 'Update user access status in demonstration store?', () => {
              window.DemoStore.toggleUserStatus(btn.dataset.toggleUser);
              window.app.showToast('Updated', 'User status updated.', 'success');
              renderSection();
            });
          });
        });
      } else {
        root.querySelectorAll('[data-save-role]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const uid = btn.dataset.saveRole;
            const sel = root.querySelector(`[data-role-select="${uid}"]`);
            if (!sel) return;
            try {
              await window.api.updateAdminUserRole(uid, sel.value);
              window.app.showToast('Role Updated', `User role updated to ${sel.value}.`, 'success');
              liveUsers = null;
              renderSection();
            } catch (err) {
              window.app.showToast('Role Update Failed', err.message || 'Unable to update role.', 'error');
            }
          });
        });
      }
      return;
    }

    // 5. WARD MANAGEMENT
    if (activeSection === 'wards') {
      const complaints = await getComplaintsData();
      const list = Array.isArray(complaints) ? complaints : [];
      const wardMap = new Map();
      list.forEach((c) => {
        const w = c.ward || c.location || 'Unspecified';
        wardMap.set(w, (wardMap.get(w) || 0) + 1);
      });
      const wardRows = Array.from(wardMap.entries());
      root.innerHTML = `
        <div class="demo-banner"><span><i class="fas fa-map-marked-alt"></i> <strong>Ward GIS Integration Pending:</strong> Geographic ward polygons and dedicated ward master APIs are pending backend integration. Counts below reflect loaded complaints only.</span></div>
        <div class="card">
          <h4 class="mb-3">Complaints by Reported Ward</h4>
          ${wardRows.length ? renderCssBars(wardRows.map(([label, value]) => ({ label, value }))) : '<p class="text-muted text-sm m-0">No ward complaint records loaded yet.</p>'}
        </div>
      `;
      return;
    }

    // 6. ANALYTICS
    if (activeSection === 'analytics') {
      const [complaints, depts, aiMetricsRes] = await Promise.all([
        getComplaintsData(),
        getDepartmentsData(),
        !isDemo && window.api ? window.api.getAdminAIMetrics().catch(() => null) : Promise.resolve(null),
      ]);
      const aiMetrics = aiMetricsRes?.data?.metrics || null;
      const list = Array.isArray(complaints) ? complaints : [];
      const sevCounts = ['low', 'medium', 'high', 'critical'].map((s) => ({
        label: s.toUpperCase(),
        value: list.filter((c) => (c.severity || 'medium') === s).length,
        color: s === 'critical' || s === 'high' ? '#DC2626' : '#087E83',
      }));
      const aiSevEntries = aiMetrics
        ? Object.entries(aiMetrics.severityDistribution || {}).map(([label, value]) => ({
            label,
            value,
            color: label === 'Critical' || label === 'High' ? '#DC2626' : '#087E83',
          }))
        : [];
      const aiCatEntries = aiMetrics
        ? Object.entries(aiMetrics.categoryDistribution || {}).map(([label, value]) => ({
            label,
            value,
            color: '#2563EB',
          }))
        : [];
      root.innerHTML = `
        <div class="row g-4">
          <div class="col-lg-6"><div class="card h-100"><h4 class="mb-3">Severity Distribution</h4>${renderCssBars(sevCounts)}</div></div>
          <div class="col-lg-6"><div class="card h-100"><h4 class="mb-3">Department SLA Performance (%)</h4>${renderCssBars(depts.map((d) => ({
            label: d.name,
            value: d.stats ? (d.stats.total > 0 ? Math.round((d.stats.resolved / d.stats.total) * 100) : 0) : (d.resolutionRate || 0),
            color: '#142D4E',
          })))}</div></div>
          ${aiMetrics ? `
            <div class="col-12">
              <div class="card">
                <div class="d-flex flex-wrap justify-content-between align-items-center mb-3">
                  <h4 class="m-0">Gemini AI Intelligence Metrics</h4>
                  <span class="badge ${aiMetrics.service?.configured ? 'badge-success' : 'badge-warning'}">
                    ${aiMetrics.service?.configured ? `Gemini Configured (${esc(aiMetrics.service.model)})` : 'Gemini Key Missing — Fallback Active'}
                  </span>
                </div>
                <div class="row g-3 mb-3">
                  <div class="col-sm-6 col-md-4"><div class="p-3 rounded" style="border:1px solid var(--border);"><div class="text-xs text-muted uppercase font-bold">Total AI Analyses</div><div class="font-bold mt-1" style="font-size:1.4rem;">${aiMetrics.totalAnalyses}</div></div></div>
                  <div class="col-sm-6 col-md-4"><div class="p-3 rounded" style="border:1px solid var(--border);"><div class="text-xs text-muted uppercase font-bold">Human Review Pending</div><div class="font-bold mt-1" style="font-size:1.4rem;color:var(--warning);">${aiMetrics.humanReviewPending}</div></div></div>
                  <div class="col-sm-6 col-md-4"><div class="p-3 rounded" style="border:1px solid var(--border);"><div class="text-xs text-muted uppercase font-bold">Fallback Analyses</div><div class="font-bold mt-1" style="font-size:1.4rem;">${aiMetrics.processingStatusCounts?.fallback || 0}</div></div></div>
                </div>
                <div class="row g-4">
                  <div class="col-lg-6"><h5>AI Severity Distribution</h5>${aiSevEntries.length ? renderCssBars(aiSevEntries) : '<p class="text-xs text-muted">No AI analyses persisted yet.</p>'}</div>
                  <div class="col-lg-6"><h5>AI Category Distribution</h5>${aiCatEntries.length ? renderCssBars(aiCatEntries) : '<p class="text-xs text-muted">No AI categories persisted yet.</p>'}</div>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
      `;
      return;
    }

    // 7. EMERGENCY REPORTS
    if (activeSection === 'emergency') {
      const complaints = await getComplaintsData();
      const list = Array.isArray(complaints) ? complaints.filter((c) => c.severity === 'critical' || c.severity === 'high') : [];
      root.innerHTML = `
        <div class="card">
          <h4 class="mb-3">High &amp; Critical Severity Reports</h4>
          ${list.length === 0 ? '<p class="text-muted text-sm m-0">No critical or high-severity reports currently in queue.</p>' : list.map((c) => `
            <div class="py-2 d-flex justify-content-between align-items-center" style="border-bottom:1px solid var(--border);">
              <div><strong>${esc(c.title)}</strong><div class="text-xs text-muted">${esc(c.ward || c.location || '')} &bull; ${esc(c.status)}</div></div>
              <a href="complaint-details.html?id=${encodeURIComponent(c.id)}" class="btn btn-outline btn-sm">Inspect</a>
            </div>
          `).join('')}
        </div>
      `;
      return;
    }

    // 8. SYSTEM ACTIVITY
    if (activeSection === 'activity') {
      const logs = await getActivityData(true);
      root.innerHTML = `
        <div class="card">${logs.length ? logs.map((l) => `<div class="py-2" style="border-bottom:1px solid var(--border);"><div class="font-medium text-sm">${esc(l.message || l.action || l.eventType)}</div><div class="text-xs text-muted">${esc(l.actorName || l.actor || 'System')} (${esc(l.actorRole || 'staff')}) &bull; ${esc(l.createdAt ? new Date(l.createdAt).toLocaleString() : (l.time || ''))}</div></div>`).join('') : '<p class="text-muted text-sm m-0">Activity feed is empty.</p>'}</div>
      `;
      return;
    }

    // 9. SETTINGS & SERVICES MANAGEMENT
    root.innerHTML = `
      <div class="row g-4">
        <div class="col-lg-5">
          <div class="card">
            <h4 class="mb-3">Control Centre Configuration</h4>
            <p class="text-sm text-muted">Active API Base: <code>${esc(window.NASHIK_CONFIG.API_BASE_URL)}</code></p>
            <p class="text-sm text-muted">Backend Health: <strong>${backendStatus.ok ? 'Connected' : 'Offline'}</strong></p>
            <div class="d-flex gap-2">
              <a href="settings.html" class="btn btn-primary btn-sm">Open Portal Settings</a>
              ${isDemo ? '<button type="button" id="adm-reset-demo" class="btn btn-outline btn-sm">Reset Demo Store</button>' : ''}
            </div>
          </div>
        </div>
        ${!isDemo ? `
          <div class="col-lg-7">
            <div class="card">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h4 class="m-0">Smart City Services Directory</h4>
                <a href="services.html" class="btn btn-outline btn-sm">Open Directory</a>
              </div>
              <form id="adm-svc-create-form" class="row g-2">
                <div class="col-md-4">
                  <select id="adm-svc-module" class="form-control form-control-sm">
                    <option value="hotels">Hotels</option>
                    <option value="parking">Parking</option>
                    <option value="ev_charging">EV Charging</option>
                    <option value="emergency">Emergency</option>
                    <option value="simhastha">Simhastha 2027</option>
                  </select>
                </div>
                <div class="col-md-4"><input id="adm-svc-name" class="form-control form-control-sm" placeholder="Name / Title" required /></div>
                <div class="col-md-4"><input id="adm-svc-area" class="form-control form-control-sm" placeholder="Area (e.g. Panchavati)" required /></div>
                <div class="col-md-6"><input id="adm-svc-addr" class="form-control form-control-sm" placeholder="Address / Summary" required /></div>
                <div class="col-md-3">
                  <select id="adm-svc-verify" class="form-control form-control-sm">
                    <option value="provisional">Provisional</option>
                    <option value="verified">Verified</option>
                    <option value="unverified">Unverified</option>
                  </select>
                </div>
                <div class="col-md-3"><button type="submit" class="btn btn-primary btn-sm w-100">Add Record</button></div>
              </form>
            </div>
          </div>
        ` : ''}
      </div>
    `;
    const svcForm = document.getElementById('adm-svc-create-form');
    if (svcForm && window.api) {
      svcForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const mod = document.getElementById('adm-svc-module').value;
        const name = document.getElementById('adm-svc-name').value.trim();
        const area = document.getElementById('adm-svc-area').value.trim();
        const addr = document.getElementById('adm-svc-addr').value.trim();
        const verificationStatus = document.getElementById('adm-svc-verify').value;
        const payload =
          mod === 'simhastha'
            ? { category: 'visitor_info', title: name, summary: addr, area, verificationStatus }
            : mod === 'emergency'
            ? { category: 'helpline', name, contactNumber: addr, area, verificationStatus }
            : { name, area, address: addr, verificationStatus };
        try {
          await window.api.createServiceRecord(mod, payload);
          window.app.showToast('Service Created', `${name} saved to Supabase.`, 'success');
          svcForm.reset();
        } catch (err) {
          window.app.showToast('Create Failed', err.message || 'Unable to create service.', 'error');
        }
      });
    }
    const resetBtn = document.getElementById('adm-reset-demo');
    if (resetBtn && window.DemoStore) {
      resetBtn.addEventListener('click', () => {
        window.DemoStore.reset();
        window.app.showToast('Demo Store Reset', 'Local demonstration records restored.', 'info');
      });
    }
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSection = btn.dataset.adminSection;
      renderSection();
    });
  });

  if (globalSearchEl) {
    globalSearchEl.addEventListener('input', () => {
      compFilters.search = globalSearchEl.value;
      userSearch = globalSearchEl.value;
      if (activeSection === 'overview') activeSection = 'complaints';
      renderSection();
    });
  }

  await refreshHealth();
  await renderSection();
});
