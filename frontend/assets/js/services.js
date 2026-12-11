/**
 * Nashik One — Smart City Services Directory Controller
 * Connects services.html to /api/v1/services in Live API mode;
 * uses DemoStore only when explicitly in Demo Mode.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('services-grid');
  const searchInput = document.getElementById('service-search');
  const countEl = document.getElementById('services-count');
  const tabs = document.querySelectorAll('#service-tabs .tab-btn');
  const bannerEl = document.getElementById('services-status-banner');

  if (!grid) return;

  const isDemo = window.api && window.api.isDemoMode();
  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));
  const params = new URLSearchParams(window.location.search);
  let activeCat = params.get('cat') || 'all';
  if (searchInput && params.get('q')) {
    searchInput.value = params.get('q');
  }

  const MODULE_PAGES = {
    bus: 'bus-services.html',
    hotels: 'hotels.html',
    parking: 'parking.html',
    'ev-charging': 'ev-charging.html',
    emergency: 'emergency-services.html',
    simhastha: 'simhastha.html',
  };

  function syncTabs() {
    tabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.cat === activeCat));
  }

  if (!isDemo && window.api) {
    if (bannerEl) {
      bannerEl.innerHTML = `<span><i class="fas fa-info-circle"></i> <strong>Static Civic Directory:</strong> Real-time bus tracking, live parking slots, and ticket booking are not yet connected to external city telemetry.</span>`;
    }

    let overview = null;
    try {
      const res = await window.api.getServicesOverview();
      overview = res?.data || null;
    } catch (err) {
      grid.innerHTML = `<div class="col-12"><div class="card text-center py-5 text-danger"><h4>Unable to load services directory</h4><p class="text-sm text-muted">${esc(err.message)}</p><a href="emergency-services.html" class="btn btn-danger btn-sm mt-2">Open Emergency Helplines</a></div></div>`;
      return;
    }

    const categories = Array.isArray(overview?.categories) ? overview.categories : [];
    const counts = overview?.counts || {};
    const countMap = {
      bus: counts.busRoutes ?? 0,
      hotels: counts.hotels ?? 0,
      parking: counts.parking ?? 0,
      'ev-charging': counts.evCharging ?? 0,
      emergency: counts.emergency ?? 0,
      simhastha: counts.simhastha ?? 0,
    };

    function renderLive() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const normalizedCat = activeCat === 'ev' ? 'ev-charging' : activeCat;
      const filtered = categories.filter((c) => {
        const catMatch = normalizedCat === 'all' || c.slug === normalizedCat;
        const textMatch = !q || `${c.name} ${c.description || ''} ${c.slug}`.toLowerCase().includes(q);
        return catMatch && textMatch;
      });

      if (countEl) countEl.textContent = String(filtered.length);
      if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-12"><div class="card text-center py-5"><h4>No matching service modules</h4><p class="text-sm text-muted">Try clearing your search or selecting All Services.</p></div></div>`;
        return;
      }

      grid.innerHTML = filtered.map((c) => {
        const href = MODULE_PAGES[c.slug] || 'services.html';
        const recordCount = countMap[c.slug] ?? 0;
        return `
          <div class="col-md-6 col-lg-4">
            <div class="card h-100 d-flex flex-column justify-content-between">
              <div>
                <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <span class="badge ${c.slug === 'emergency' ? 'badge-danger' : 'badge-info'} text-uppercase">${esc(c.slug)}</span>
                  <i class="fas ${esc(c.icon || 'fa-city')} text-muted"></i>
                </div>
                <h4 class="mb-2">${esc(c.name)}</h4>
                <p class="text-xs font-bold text-muted mb-2">${recordCount} database record(s)</p>
                <p class="text-sm text-muted mb-3">${esc(c.description || '')}</p>
              </div>
              <a href="${href}" class="btn btn-primary btn-sm w-100">Open ${esc(c.name)}</a>
            </div>
          </div>
        `;
      }).join('');
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        syncTabs();
        renderLive();
      });
    });
    if (searchInput) searchInput.addEventListener('input', renderLive);
    syncTabs();
    renderLive();
    return;
  }

  // Demo Mode fallback
  if (!window.DemoStore) return;
  function renderDemo() {
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const list = window.DemoStore.getServices().filter((item) => {
      const catMatch = activeCat === 'all' || item.category === activeCat;
      const textMatch = !query || `${item.title} ${item.location} ${item.details}`.toLowerCase().includes(query);
      return catMatch && textMatch;
    });
    if (countEl) countEl.textContent = String(list.length);
    grid.innerHTML = list.map((s) => `
      <div class="col-md-6 col-lg-4">
        <div class="card h-100 d-flex flex-column justify-content-between">
          <div>
            <span class="badge badge-info text-uppercase mb-2">${esc(s.category)}</span>
            <h4 class="mb-2">${esc(s.title)}</h4>
            <p class="text-xs text-muted mb-2">${esc(s.location)}</p>
            <p class="text-sm text-muted mb-3">${esc(s.details)}</p>
          </div>
          <a href="${MODULE_PAGES[s.category === 'ev' ? 'ev-charging' : s.category] || 'services.html'}" class="btn btn-outline btn-sm w-100">Explore</a>
        </div>
      </div>
    `).join('');
  }
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.cat;
      syncTabs();
      renderDemo();
    });
  });
  if (searchInput) searchInput.addEventListener('input', renderDemo);
  syncTabs();
  renderDemo();
});
