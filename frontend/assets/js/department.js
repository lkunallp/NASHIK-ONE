/**
 * Nashik One — Department Portal Controller
 * Uses /api/v1/departments and /api/v1/complaints in Real API mode;
 * uses DemoStore only when explicitly in Demo Mode.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const queueBody = document.getElementById('dept-queue-body');
  if (!queueBody) return;

  const isDemo = window.api && window.api.isDemoMode();
  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));
  const deptSelect = document.getElementById('dept-filter-select');
  const statusSelect = document.getElementById('dept-status-select');
  const kpiWrap = document.getElementById('dept-kpis');
  const chartEl = document.getElementById('deptSlaChart');

  let liveDepartments = [];
  let slaChart = null;

  if (isDemo && window.DemoStore) {
    const departments = window.DemoStore.getDepartments();
    if (deptSelect) {
      deptSelect.innerHTML =
        `<option value="all">All Departments</option>` +
        departments.map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('');
    }
    if (chartEl && typeof Chart !== 'undefined' && departments.length > 0) {
      slaChart = new Chart(chartEl.getContext('2d'), {
        type: 'bar',
        data: {
          labels: departments.map((d) => d.name),
          datasets: [{
            label: 'SLA Resolution Rate (%)',
            data: departments.map((d) => d.resolutionRate),
            backgroundColor: '#2563EB',
            borderRadius: 6,
          }],
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: true, max: 100 } },
        },
      });
    }
  } else if (window.api) {
    try {
      const meRes = await window.api.getMyDepartments();
      liveDepartments = Array.isArray(meRes?.data?.departments) ? meRes.data.departments : [];
      if (liveDepartments.length === 0) {
        const allRes = await window.api.getDepartments();
        liveDepartments = Array.isArray(allRes?.data?.departments) ? allRes.data.departments : [];
      }
      if (deptSelect) {
        if (liveDepartments.length > 0) {
          deptSelect.innerHTML = liveDepartments
            .map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`)
            .join('');
        } else {
          deptSelect.innerHTML = `<option value="">No Department Assigned</option>`;
        }
      }
    } catch (err) {
      if (deptSelect) {
        deptSelect.innerHTML = `<option value="">Departments Unavailable</option>`;
      }
    }
  }

  function renderChart(labels, values) {
    if (!chartEl || typeof Chart === 'undefined' || labels.length === 0) return;
    if (slaChart) slaChart.destroy();
    slaChart = new Chart(chartEl.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'SLA Resolution Rate (%)',
          data: values,
          backgroundColor: '#2563EB',
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true, max: 100 } },
      },
    });
  }

  async function render() {
    const dept = deptSelect ? deptSelect.value : 'all';
    const st = statusSelect ? statusSelect.value : 'all';
    let list = [];
    let statsSummary = null;

    if (isDemo && window.DemoStore) {
      list = window.DemoStore.getComplaints().filter((c) => {
        return (dept === 'all' || c.department === dept) && (st === 'all' || c.status === st);
      });
    } else if (window.api) {
      queueBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">Loading department queue...</td></tr>`;
      try {
        if (dept && dept !== 'all') {
          const [qRes, sRes, pRes] = await Promise.all([
            window.api.getDepartmentComplaints(dept, { limit: 50, status: st }),
            window.api.getDepartmentStats(dept),
            window.api.getDepartmentPerformance(dept),
          ]);
          list = Array.isArray(qRes?.data) ? qRes.data : [];
          statsSummary = sRes?.data?.stats || null;
          const perf = pRes?.data?.performance;
          if (perf) {
            const activeDept = liveDepartments.find((d) => String(d.id) === String(dept));
            renderChart([activeDept ? activeDept.name : 'Department'], [perf.resolutionRate ?? 0]);
          }
        } else {
          const res = await window.api.getComplaints({ limit: 50, status: st });
          list = Array.isArray(res?.data) ? res.data : [];
        }
      } catch (err) {
        queueBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">Unable to load queue: ${esc(err.message)}</td></tr>`;
        return;
      }
    }

    if (kpiWrap) {
      const totalCount = statsSummary ? statsSummary.total : list.length;
      const openCount = statsSummary
        ? (statsSummary.pending || 0) + (statsSummary.in_progress || 0)
        : list.filter((c) => c.status !== 'resolved' && c.status !== 'closed').length;
      const resolvedCount = statsSummary
        ? (statsSummary.resolved || 0) + (statsSummary.closed || 0)
        : list.filter((c) => c.status === 'resolved' || c.status === 'closed').length;
      kpiWrap.innerHTML = `
        <div class="col-md-4"><div class="card"><div class="text-xs text-muted uppercase font-bold">Assigned Tickets</div><div class="font-bold mt-1" style="font-size:1.6rem;">${totalCount}</div></div></div>
        <div class="col-md-4"><div class="card"><div class="text-xs text-muted uppercase font-bold">Active / Open</div><div class="font-bold mt-1" style="font-size:1.6rem;color:var(--warning);">${openCount}</div></div></div>
        <div class="col-md-4"><div class="card"><div class="text-xs text-muted uppercase font-bold">Resolved</div><div class="font-bold mt-1" style="font-size:1.6rem;color:var(--success);">${resolvedCount}</div></div></div>
      `;
    }

    if (list.length === 0) {
      queueBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No tickets in this department queue.</td></tr>`;
      return;
    }

    queueBody.innerHTML = list.map((c) => `
      <tr>
        <td><strong>${esc(String(c.id).slice(0, 14))}</strong></td>
        <td>
          <div class="font-medium">${esc(c.title)}</div>
          <div class="text-xs text-muted">${esc(c.ward || c.location || '')}</div>
        </td>
        <td>${esc(c.departmentName || c.department || 'Assigned Dept')}</td>
        <td><span class="badge ${c.severity === 'critical' || c.severity === 'high' ? 'badge-danger' : 'badge-warning'} text-uppercase">${esc(c.severity || 'medium')}</span></td>
        <td><span class="badge ${c.status === 'resolved' ? 'badge-success' : c.status === 'in_progress' ? 'badge-info' : 'badge-warning'} text-uppercase">${esc(String(c.status).replace('_', ' '))}</span></td>
        <td>
          <button type="button" class="btn btn-primary btn-sm" data-manage-id="${esc(c.id)}">Update Status</button>
        </td>
      </tr>
    `).join('');

    queueBody.querySelectorAll('[data-manage-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = list.find((x) => String(x.id) === btn.dataset.manageId);
        if (!item) return;

        let aiBlock = '';
        let aiRecord = null;
        if (!isDemo && window.api) {
          try {
            const aiRes = await window.api.getComplaintAIAnalysis(item.id);
            aiRecord = aiRes?.data?.analysis || null;
          } catch {
            aiRecord = null;
          }
          if (aiRecord) {
            aiBlock = `
              <div class="p-3 mb-3 rounded" style="background: var(--bg-soft, #f8fafc); border: 1px solid var(--border);">
                <div class="d-flex justify-content-between align-items-center mb-1">
                  <span class="text-xs font-bold uppercase text-primary"><i class="fas fa-microchip"></i> AI Advisory (${esc(aiRecord.processingStatus)})</span>
                  <span class="badge badge-info text-uppercase">${esc(aiRecord.reviewStatus || 'pending')}</span>
                </div>
                <div class="text-xs mb-1"><strong>Category:</strong> ${esc(aiRecord.category)} &bull; <strong>Severity:</strong> ${esc(aiRecord.severity)} &bull; <strong>Confidence:</strong> ${aiRecord.confidence !== undefined ? `${Math.round(aiRecord.confidence * 100)}%` : '-'}</div>
                <div class="text-xs mb-1"><strong>Recommended Dept:</strong> ${esc(aiRecord.department || 'Unmatched')}</div>
                <div class="text-xs text-muted mb-2">${esc(aiRecord.reasoning || aiRecord.summary)}</div>
                <div class="d-flex flex-wrap gap-2 align-items-center">
                  <button type="button" class="btn btn-outline btn-sm" id="ai-accept-btn">Accept AI</button>
                  <select id="ai-correct-sev" class="form-control form-control-sm" style="width:120px;">
                    <option value="">Severity...</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <button type="button" class="btn btn-outline btn-sm" id="ai-correct-btn">Correct AI</button>
                </div>
              </div>
            `;
          } else {
            aiBlock = `<div class="text-xs text-muted mb-3">AI analysis unavailable or pending for this ticket.</div>`;
          }
        }

        window.app.openModal(`Manage ${String(item.id).slice(0, 14)}`, `
          <p class="font-bold mb-1">${esc(item.title)}</p>
          <p class="text-xs text-muted mb-3">${esc(item.departmentName || item.department || '')} &bull; ${esc(item.ward || item.location || '')}</p>
          ${aiBlock}
          <form id="dept-update-form">
            <div class="form-group">
              <label class="form-label" for="dept-new-status">Workflow Status</label>
              <select id="dept-new-status" class="form-control">
                <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="in_progress" ${item.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                <option value="resolved" ${item.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                <option value="rejected" ${item.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                <option value="closed" ${item.status === 'closed' ? 'selected' : ''}>Closed</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="dept-note">Officer Action Note</label>
              <textarea id="dept-note" class="form-control" rows="3" required placeholder="Enter inspection / field update..."></textarea>
            </div>
            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-outline btn-sm" id="dept-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Update</button>
            </div>
          </form>
        `);
        document.getElementById('dept-cancel').addEventListener('click', () => window.app.closeModal());
        const acceptBtn = document.getElementById('ai-accept-btn');
        if (acceptBtn) {
          acceptBtn.addEventListener('click', async () => {
            try {
              await window.api.reviewComplaintAI(item.id, { reviewStatus: 'accepted' });
              window.app.showToast('AI Accepted', 'AI recommendation marked as accepted.', 'success');
              window.app.closeModal();
              render();
            } catch (err) {
              window.app.showToast('Review Failed', err.message || 'Unable to save review.', 'error');
            }
          });
        }
        const correctBtn = document.getElementById('ai-correct-btn');
        if (correctBtn) {
          correctBtn.addEventListener('click', async () => {
            const sev = document.getElementById('ai-correct-sev')?.value;
            if (!sev) {
              window.app.showToast('Select Severity', 'Choose a corrected severity level first.', 'warning');
              return;
            }
            try {
              await window.api.reviewComplaintAI(item.id, {
                reviewStatus: 'corrected',
                reviewedSeverity: sev,
              });
              window.app.showToast('AI Corrected', `Severity override (${sev}) saved while preserving original AI output.`, 'success');
              window.app.closeModal();
              render();
            } catch (err) {
              window.app.showToast('Review Failed', err.message || 'Unable to save correction.', 'error');
            }
          });
        }
        document.getElementById('dept-update-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const newStatus = document.getElementById('dept-new-status').value;
          const note = document.getElementById('dept-note').value.trim();

          if (isDemo && window.DemoStore) {
            window.DemoStore.updateComplaintStatus(item.id, newStatus, note, `${item.department} Officer`);
            window.app.closeModal();
            window.app.showToast('Status Updated (Demo)', `${item.id} moved to ${newStatus.replace('_', ' ')}`, 'success');
            render();
            return;
          }

          try {
            if (newStatus === item.status && dept && dept !== 'all') {
              await window.api.addDepartmentNote(dept, item.id, note);
              window.app.closeModal();
              window.app.showToast('Note Added', 'Internal operational note saved.', 'success');
            } else {
              await window.api.updateComplaintStatus(item.id, newStatus, note);
              window.app.closeModal();
              window.app.showToast('Status Saved', `${String(item.id).slice(0, 14)} updated to ${newStatus.replace('_', ' ')}`, 'success');
            }
            render();
          } catch (err) {
            window.app.showToast('Update Rejected', err.message || 'Status transition failed.', 'error');
          }
        });
      });
    });
  }

  if (deptSelect) deptSelect.addEventListener('change', render);
  if (statusSelect) statusSelect.addEventListener('change', render);
  await render();
});
