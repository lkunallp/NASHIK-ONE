/**
 * Nashik One — Citizen Complaints, AI Triage & Details Controller
 * Uses real /api/v1/complaints endpoints by default; DemoStore only when explicitly in Demo Mode.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const isDemo = window.api && window.api.isDemoMode();
  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));

  const CATEGORY_MAP = {
    'Water Supply': 'water',
    'Roads & Traffic': 'roads',
    'Street Lighting': 'streetlights',
    'Sanitation': 'sanitation',
    'Simhastha 2027': 'other',
  };

  const STATUS_BADGE = {
    pending: 'badge-warning',
    in_progress: 'badge-info',
    resolved: 'badge-success',
    rejected: 'badge-danger',
    closed: 'badge-neutral',
  };
  const SEVERITY_BADGE = {
    low: 'badge-neutral',
    medium: 'badge-warning',
    high: 'badge-danger',
    critical: 'badge-danger',
  };

  // 1. Complaints List Page (complaints.html)
  const tableBody = document.getElementById('complaints-table-body');
  if (tableBody) {
    const searchEl = document.getElementById('complaints-search');
    const statusEl = document.getElementById('complaints-status-filter');
    const catEl = document.getElementById('complaints-category-filter');
    const paginationEl = document.getElementById('complaints-pagination');
    let page = 1;
    const pageSize = 5;

    async function renderList() {
      const q = (searchEl ? searchEl.value : '').trim();
      const st = statusEl ? statusEl.value : 'all';
      const catRaw = catEl ? catEl.value : 'all';
      const catApi = CATEGORY_MAP[catRaw] || (catRaw === 'all' ? 'all' : catRaw.toLowerCase());

      let slice = [];
      let total = 0;
      let totalPages = 1;

      if (isDemo && window.DemoStore) {
        const filtered = window.DemoStore.getComplaints().filter((c) => {
          const matchQ = !q || `${c.id} ${c.title} ${c.ward} ${c.department}`.toLowerCase().includes(q.toLowerCase());
          const matchSt = st === 'all' || c.status === st;
          const matchCat = catRaw === 'all' || c.category === catRaw || c.category === catApi;
          return matchQ && matchSt && matchCat;
        });
        total = filtered.length;
        totalPages = Math.max(1, Math.ceil(total / pageSize));
        if (page > totalPages) page = totalPages;
        slice = filtered.slice((page - 1) * pageSize, page * pageSize);
      } else if (window.api) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">Loading complaints from server...</td></tr>`;
        try {
          const res = await window.api.getComplaints({
            page,
            limit: pageSize,
            status: st,
            category: catApi,
            search: q,
          });
          slice = Array.isArray(res?.data) ? res.data : [];
          const pg = res?.meta?.pagination || {};
          total = pg.total ?? slice.length;
          totalPages = pg.totalPages ?? 1;
        } catch (err) {
          tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">Error loading complaints: ${esc(err.message)}</td></tr>`;
          return;
        }
      }

      if (slice.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" class="text-center py-4 text-muted">
              No complaints match your current filters. <a href="new-complaint.html" class="text-primary font-bold">Register a new complaint</a>.
            </td>
          </tr>
        `;
      } else {
        tableBody.innerHTML = slice.map((c) => `
          <tr>
            <td><strong>${esc(String(c.id).slice(0, 14))}</strong></td>
            <td>
              <div class="font-medium">${esc(c.title)}</div>
              <div class="text-xs text-muted">${esc(c.ward)}</div>
            </td>
            <td>${esc(c.departmentName || c.department || 'Unassigned')}</td>
            <td><span class="badge ${SEVERITY_BADGE[c.severity] || 'badge-neutral'} text-uppercase">${esc(c.severity || 'medium')}</span></td>
            <td><span class="badge ${STATUS_BADGE[c.status] || 'badge-neutral'} text-uppercase">${esc(String(c.status).replace('_', ' '))}</span></td>
            <td><a href="complaint-details.html?id=${encodeURIComponent(c.id)}" class="btn btn-outline btn-sm">Details</a></td>
          </tr>
        `).join('');
      }

      if (paginationEl) {
        paginationEl.innerHTML = `
          <span class="text-xs text-muted">Page ${page} of ${totalPages} (${total} total)</span>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-outline btn-sm" id="pg-prev" ${page <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" class="btn btn-outline btn-sm" id="pg-next" ${page >= totalPages ? 'disabled' : ''}>Next</button>
          </div>
        `;
        document.getElementById('pg-prev').addEventListener('click', () => { if (page > 1) { page--; renderList(); } });
        document.getElementById('pg-next').addEventListener('click', () => { if (page < totalPages) { page++; renderList(); } });
      }
    }

    if (searchEl) searchEl.addEventListener('input', () => { page = 1; renderList(); });
    if (statusEl) statusEl.addEventListener('change', () => { page = 1; renderList(); });
    if (catEl) catEl.addEventListener('change', () => { page = 1; renderList(); });
    renderList();
  }

  // 2. New Complaint Form + Live AI Triage Preview (new-complaint.html)
  const newForm = document.getElementById('new-complaint-form');
  if (newForm) {
    const titleEl = document.getElementById('complaint-title');
    const catEl = document.getElementById('complaint-category');
    const descEl = document.getElementById('complaint-description');
    const aiBtn = document.getElementById('ai-analyze-btn');
    const aiOut = document.getElementById('ai-preview-output');
    const useLocBtn = document.getElementById('complaint-use-location-btn');
    const clearLocBtn = document.getElementById('complaint-clear-location-btn');
    const latInput = document.getElementById('complaint-lat');
    const lngInput = document.getElementById('complaint-lng');
    const coordsStatusEl = document.getElementById('complaint-coords-status');
    const mapPreviewEl = document.getElementById('complaint-map-preview');

    function setComplaintCoords(lat, lng) {
      if (!latInput || !lngInput) return;
      if (window.NashikLocation && window.NashikLocation.validateCoordinates(lat, lng)) {
        latInput.value = String(lat);
        lngInput.value = String(lng);
        if (coordsStatusEl) {
          coordsStatusEl.innerHTML = `<span class="text-success font-bold">Attached coordinates: ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}</span>`;
        }
        if (clearLocBtn) clearLocBtn.style.display = 'inline-flex';
        if (mapPreviewEl && window.NashikMaps) {
          window.NashikMaps.renderMap(mapPreviewEl, {
            center: { lat: Number(lat), lng: Number(lng) },
            markers: [{ name: 'Selected Complaint Location', lat: Number(lat), lng: Number(lng) }],
            onSelectLocation: (pt) => setComplaintCoords(pt.lat, pt.lng),
          });
        }
      } else {
        latInput.value = '';
        lngInput.value = '';
        if (coordsStatusEl) {
          coordsStatusEl.textContent = 'Optional: attach coordinates only if you choose to share your location.';
        }
        if (clearLocBtn) clearLocBtn.style.display = 'none';
        if (mapPreviewEl) mapPreviewEl.innerHTML = '';
      }
    }

    if (useLocBtn && window.NashikLocation) {
      useLocBtn.addEventListener('click', async () => {
        useLocBtn.disabled = true;
        useLocBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Locating...';
        try {
          const pos = await window.NashikLocation.getCurrentPosition();
          setComplaintCoords(pos.lat, pos.lng);
        } catch (err) {
          if (coordsStatusEl) coordsStatusEl.textContent = err.message;
          if (window.app) window.app.showToast('Location Unavailable', err.message, 'warning');
        } finally {
          useLocBtn.disabled = false;
          useLocBtn.innerHTML = '<i class="fas fa-location-arrow"></i> Use Current Location';
        }
      });
    }
    if (clearLocBtn) {
      clearLocBtn.addEventListener('click', () => setComplaintCoords(null, null));
    }

    async function renderAiPreview() {
      if (!aiOut) return;
      if (isDemo && window.DemoStore) {
        const ai = window.DemoStore.analyzeComplaintText(titleEl.value, descEl.value, catEl.value);
        aiOut.innerHTML = `
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="badge badge-info"><i class="fas fa-microchip"></i> Demonstration AI Triage</span>
            <span class="text-xs text-muted">Confidence: ${esc(ai.confidence)}</span>
          </div>
          <div class="mb-2"><strong>Classification:</strong> ${esc(ai.classification)}</div>
          <div class="mb-2"><strong>Severity Indicator:</strong> <span class="badge ${SEVERITY_BADGE[ai.severityKey] || 'badge-warning'}">${esc(ai.severity)}</span></div>
          <div class="mb-2"><strong>Recommended Dept:</strong> <span class="text-primary font-bold">${esc(ai.recommendedDepartment)}</span></div>
          <p class="text-sm text-muted mb-2">${esc(ai.explanation)}</p>
          <div class="text-xs font-bold uppercase text-muted mb-1">Suggested Next Actions</div>
          <ul class="text-sm m-0" style="padding-left: 1.2rem;">
            ${ai.nextActions.map((a) => `<li>${esc(a)}</li>`).join('')}
          </ul>
        `;
        return;
      }

      const title = titleEl.value.trim();
      const description = descEl.value.trim();
      if (title.length < 3 || description.length < 5 || !window.api) {
        return;
      }

      aiOut.innerHTML = `<div class="text-sm text-muted py-2"><i class="fas fa-spinner fa-spin"></i> Running advisory AI classification...</div>`;
      try {
        const res = await window.api.analyzeComplaint({
          title,
          description,
          category: catEl.value,
          ward: document.getElementById('complaint-ward')?.value || '',
          address: document.getElementById('complaint-location')?.value?.trim() || '',
        });
        const ai = res?.data?.analysis;
        if (!ai) throw new Error('AI triage unavailable.');
        const sevKey = String(ai.severity || 'medium').toLowerCase();
        aiOut.innerHTML = `
          <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="badge badge-info"><i class="fas fa-microchip"></i> AI Advisory Recommendation</span>
            <span class="text-xs text-muted">${ai.processingStatus === 'fallback' ? 'Fallback Triage' : 'Gemini Triage'}</span>
          </div>
          <div class="mb-2"><strong>Detected Category:</strong> ${esc(ai.category)}</div>
          <div class="mb-2"><strong>Severity Recommendation:</strong> <span class="badge ${SEVERITY_BADGE[sevKey] || 'badge-warning'}">${esc(ai.severity)}</span></div>
          ${ai.recommendedDepartmentName ? `<div class="mb-2"><strong>Suggested Dept:</strong> <span class="text-primary font-bold">${esc(ai.recommendedDepartmentName)}</span></div>` : ''}
          <p class="text-sm text-muted mb-2">${esc(ai.summary)}</p>
          <div class="text-xs font-bold uppercase text-muted mb-1">Advisory Guidance</div>
          <p class="text-sm mb-0">${esc(ai.recommendedAction)}</p>
        `;
      } catch (err) {
        aiOut.innerHTML = `<div class="text-sm text-muted">AI advisory preview unavailable (${esc(err.message)}). You can still submit your complaint normally.</div>`;
      }
    }

    if (aiBtn) aiBtn.addEventListener('click', renderAiPreview);

    newForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = newForm.querySelector('button[type="submit"]');
      if (submitBtn && submitBtn.disabled) return;

      const title = titleEl.value.trim();
      const categoryLabel = catEl.value;
      const ward = document.getElementById('complaint-ward').value;
      const location = document.getElementById('complaint-location').value.trim();
      const description = descEl.value.trim();

      if (title.length < 5 || description.length < 10 || !location) {
        window.app.showToast('Validation Error', 'Please complete title (min 5 chars), location, and description (min 10 chars).', 'error');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
      }

      if (isDemo && window.DemoStore) {
        const user = window.api && window.api.getStoredUser();
        const created = window.DemoStore.addComplaint({
          title,
          category: categoryLabel,
          ward,
          location,
          description,
          citizenName: (user && (user.fullName || user.name || user.email)) || 'Aarav Deshmukh',
          citizenEmail: (user && user.email) || 'citizen@nashik.gov.in',
        });
        window.app.showToast('Complaint Registered (Demo)', `Tracking ID: ${created.id}`, 'success');
        setTimeout(() => { window.location.href = `complaint-details.html?id=${encodeURIComponent(created.id)}`; }, 500);
        return;
      }

      try {
        const rawLat = latInput ? latInput.value : '';
        const rawLng = lngInput ? lngInput.value : '';
        const hasValidCoords =
          rawLat !== '' &&
          rawLng !== '' &&
          window.NashikLocation &&
          window.NashikLocation.validateCoordinates(rawLat, rawLng);
        const res = await window.api.createComplaint({
          title,
          category: CATEGORY_MAP[categoryLabel] || 'other',
          subCategory: categoryLabel,
          ward,
          address: location,
          lat: hasValidCoords ? Number(rawLat) : null,
          lng: hasValidCoords ? Number(rawLng) : null,
          description,
          severity: 'medium',
          priority: 'medium',
        });
        const created = res?.data?.complaint || res?.complaint;
        window.app.showToast('Complaint Saved', `Ticket ID: ${created.id}`, 'success');
        setTimeout(() => { window.location.href = `complaint-details.html?id=${encodeURIComponent(created.id)}`; }, 500);
      } catch (err) {
        window.app.showToast('Submission Failed', err.message || 'Unable to save complaint to backend.', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Complaint';
        }
      }
    });
  }

  // 3. Complaint Details Page (complaint-details.html)
  const detailContainer = document.getElementById('complaint-detail-root');
  if (detailContainer) {
    const id = new URLSearchParams(window.location.search).get('id');
    let item = null;
    let timeline = [];

    if (isDemo && window.DemoStore) {
      const all = window.DemoStore.getComplaints();
      item = (id && window.DemoStore.getComplaintById(id)) || all[0];
      timeline = item ? (item.timeline || []) : [];
    } else if (window.api) {
      if (!id) {
        detailContainer.innerHTML = `<div class="card text-center py-5"><h4>No complaint ID specified</h4><a href="complaints.html" class="btn btn-primary btn-sm mt-2">Back to List</a></div>`;
        return;
      }
      detailContainer.innerHTML = `<div class="card text-center py-5 text-muted">Loading complaint details...</div>`;
      try {
        const [compRes, tlRes, aiRes] = await Promise.all([
          window.api.getComplaintById(id),
          window.api.getComplaintTimeline(id),
          window.api.getComplaintAIAnalysis(id).catch(() => null),
        ]);
        item = compRes?.data?.complaint || null;
        timeline = Array.isArray(tlRes?.data?.timeline) ? tlRes.data.timeline : [];
        if (item) item.liveAi = aiRes?.data?.analysis || null;
      } catch (err) {
        detailContainer.innerHTML = `<div class="card text-center py-5 text-danger"><h4>Unable to load complaint</h4><p class="text-sm">${esc(err.message)}</p><a href="complaints.html" class="btn btn-outline btn-sm mt-2">Back to List</a></div>`;
        return;
      }
    }

    if (!item) {
      detailContainer.innerHTML = `<div class="card text-center py-5"><h4>Complaint not found</h4><a href="complaints.html" class="btn btn-primary btn-sm mt-2">Back to List</a></div>`;
      return;
    }

    const ai = isDemo && window.DemoStore
      ? (item.ai || window.DemoStore.analyzeComplaintText(item.title, item.description, item.category))
      : item.liveAi;

    detailContainer.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <div class="text-xs font-bold text-muted uppercase">${esc(item.id)} &bull; ${esc(item.ward)}</div>
          <h2 class="mt-1 mb-1">${esc(item.title)}</h2>
          <div class="d-flex flex-wrap gap-2 mt-2">
            <span class="badge ${STATUS_BADGE[item.status] || 'badge-neutral'} text-uppercase">${esc(String(item.status).replace('_', ' '))}</span>
            <span class="badge ${SEVERITY_BADGE[item.severity] || 'badge-warning'} text-uppercase">${esc(item.severity || 'medium')} Severity</span>
            <span class="badge badge-primary">${esc(item.departmentName || item.department || 'Unassigned')}</span>
          </div>
        </div>
        <a href="complaints.html" class="btn btn-outline btn-sm">&larr; All Complaints</a>
      </div>

      <div class="row g-4">
        <div class="col-lg-7">
          <div class="card mb-4">
            <h4 class="mb-2">Citizen Report Details</h4>
            <p class="text-sm text-muted mb-2"><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${esc(item.address || item.location)}</p>
            <p class="mb-0">${esc(item.description)}</p>
          </div>

          <div class="card">
            <h4 class="mb-3">Resolution Timeline</h4>
            <div class="timeline">
              ${timeline.map((t) => `
                <div class="timeline-item">
                  <div class="font-bold text-sm text-uppercase">${esc(String(t.status || t.eventType || '').replace('_', ' '))}</div>
                  <div class="text-sm">${esc(t.message || t.note)}</div>
                  <div class="text-xs text-muted">${esc(t.updatedByName || t.actor || 'System')} &bull; ${esc(t.createdAt ? new Date(t.createdAt).toLocaleString() : (t.time || ''))}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="col-lg-5">
          <div class="ai-panel">
            ${!ai ? `
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge badge-info"><i class="fas fa-microchip"></i> AI Advisory Triage</span>
                <span class="text-xs text-muted">Unavailable</span>
              </div>
              <p class="text-sm text-muted mb-0">AI triage analysis is currently unavailable or pending for this complaint.</p>
            ` : isDemo ? `
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge badge-info"><i class="fas fa-microchip"></i> AI Triage &amp; Analysis</span>
                <span class="text-xs text-muted">${esc(ai.confidence || 'Demo')}</span>
              </div>
              <h4 class="mb-2">${esc(ai.classification)}</h4>
              <p class="text-sm mb-2"><strong>Severity:</strong> ${esc(ai.severity)}</p>
              <p class="text-sm mb-2"><strong>Recommended Dept:</strong> ${esc(ai.recommendedDepartment)}</p>
              <p class="text-sm text-muted mb-3">${esc(ai.explanation)}</p>
              <div class="text-xs font-bold uppercase text-muted mb-1">Suggested Next Actions</div>
              <ul class="text-sm m-0" style="padding-left: 1.2rem;">
                ${(ai.nextActions || []).map((a) => `<li>${esc(a)}</li>`).join('')}
              </ul>
            ` : `
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="badge badge-info"><i class="fas fa-microchip"></i> AI-Generated Advisory Recommendation</span>
                <span class="text-xs text-muted">${esc(ai.reviewStatus || 'pending')}</span>
              </div>
              <h4 class="mb-2">${esc(ai.category)}</h4>
              <p class="text-sm mb-2"><strong>Severity Recommendation:</strong> <span class="badge ${SEVERITY_BADGE[String(ai.severity || 'medium').toLowerCase()] || 'badge-warning'}">${esc(ai.severity)}</span></p>
              ${ai.recommendedDepartmentName || ai.department ? `<p class="text-sm mb-2"><strong>Suggested Dept:</strong> ${esc(ai.recommendedDepartmentName || ai.department)}</p>` : ''}
              <p class="text-sm text-muted mb-2">${esc(ai.summary)}</p>
              ${ai.reasoning ? `<p class="text-xs text-muted mb-2"><strong>Staff Reasoning:</strong> ${esc(ai.reasoning)} (${ai.confidence !== undefined ? `${Math.round(ai.confidence * 100)}%` : ''})</p>` : ''}
              <div class="text-xs font-bold uppercase text-muted mb-1">Advisory Next Step</div>
              <p class="text-sm mb-0">${esc(ai.recommendedAction)}</p>
            `}
          </div>
        </div>
      </div>
    `;
  }
});
