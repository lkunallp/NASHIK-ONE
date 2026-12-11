/**
 * Nashik One — Location Intelligence & Nearby Services Controller
 * Powers location.html and nearby-services.html.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const resultsGrid = document.getElementById('nearby-results-grid');
  if (!resultsGrid || !window.NashikLocation) return;

  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));
  const mapContainer = document.getElementById('location-map-container');
  const useGpsBtn = document.getElementById('use-my-location-btn');
  const presetSelect = document.getElementById('manual-location-preset');
  const catSelect = document.getElementById('nearby-category');
  const radiusSelect = document.getElementById('nearby-radius');
  const searchInput = document.getElementById('nearby-search');
  const statusEl = document.getElementById('location-status-banner');

  let activeCenter = { lat: 19.9975, lng: 73.7898, label: 'Nashik CBS (Default)' };

  if (presetSelect) {
    presetSelect.innerHTML = window.NashikLocation.NASHIK_PRESETS.map(
      (p) => `<option value="${esc(p.id)}">${esc(p.label)}</option>`
    ).join('');
    presetSelect.addEventListener('change', () => {
      const chosen = window.NashikLocation.NASHIK_PRESETS.find((p) => p.id === presetSelect.value);
      if (chosen) {
        activeCenter = { lat: chosen.lat, lng: chosen.lng, label: chosen.label };
        if (statusEl) {
          statusEl.innerHTML = `<i class="fas fa-map-pin"></i> Manual reference: <strong>${esc(chosen.label)}</strong> (${chosen.lat.toFixed(4)}, ${chosen.lng.toFixed(4)})`;
        }
        loadNearby();
      }
    });
  }

  async function loadNearby() {
    resultsGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted"><i class="fas fa-spinner fa-spin"></i> Searching nearby verified services...</div></div>`;
    let items = [];
    try {
      const res = await window.api.getNearbyServices({
        lat: activeCenter.lat,
        lng: activeCenter.lng,
        radius: radiusSelect ? radiusSelect.value : 15,
        category: catSelect ? catSelect.value : 'all',
        search: searchInput ? searchInput.value.trim() : '',
        limit: 30,
      });
      items = Array.isArray(res?.data) ? res.data : [];
    } catch (err) {
      resultsGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to query nearby services: ${esc(err.message)}</div></div>`;
      if (mapContainer && window.NashikMaps) {
        window.NashikMaps.renderFallback(mapContainer, { center: activeCenter, markers: [] });
      }
      return;
    }

    if (mapContainer && window.NashikMaps) {
      await window.NashikMaps.renderMap(mapContainer, {
        center: activeCenter,
        markers: items,
      });
    }

    if (items.length === 0) {
      resultsGrid.innerHTML = `
        <div class="col-12">
          <div class="card text-center py-5">
            <i class="fas fa-compass fs-2 text-muted mb-2"></i>
            <h4>No geo-tagged services within ${esc(radiusSelect ? radiusSelect.value : '15')} km</h4>
            <p class="text-sm text-muted mb-0">Only records with verified/stored coordinates appear here. Try increasing the radius or switching category.</p>
          </div>
        </div>
      `;
      return;
    }

    resultsGrid.innerHTML = items.map((item) => {
      const dirUrl = window.NashikLocation.buildDirectionsUrl(item);
      const distLabel = window.NashikLocation.formatDistance(item.distanceKm);
      return `
        <div class="col-md-6 col-lg-4">
          <div class="card h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                <span class="badge badge-info text-uppercase">${esc(String(item.category).replace('_', ' '))}</span>
                <span class="badge badge-primary">${esc(distLabel)}</span>
              </div>
              <h4 class="mb-1">${esc(item.name)}</h4>
              <p class="text-xs text-muted mb-2"><i class="fas fa-map-marker-alt"></i> ${esc(item.area || 'Nashik')}${item.address ? ` &bull; ${esc(item.address)}` : ''}</p>
              <p class="text-xs text-muted mb-3">Status: <strong>${esc(item.verificationStatus)}</strong> &bull; ${esc(item.sourceAttribution)}</p>
            </div>
            <div class="d-flex flex-wrap gap-2">
              ${item.contactNumber ? `<a href="tel:${esc(item.contactNumber)}" class="btn btn-danger btn-sm"><i class="fas fa-phone-alt"></i> ${esc(item.contactNumber)}</a>` : ''}
              ${dirUrl ? `<a href="${esc(dirUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm flex-grow-1"><i class="fas fa-directions"></i> Directions</a>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  if (useGpsBtn) {
    useGpsBtn.addEventListener('click', async () => {
      useGpsBtn.disabled = true;
      useGpsBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Requesting Location...';
      try {
        const pos = await window.NashikLocation.getCurrentPosition();
        activeCenter = { lat: pos.lat, lng: pos.lng, label: 'Your Current Location' };
        if (statusEl) {
          statusEl.innerHTML = `<i class="fas fa-check-circle text-success"></i> Using your current location (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}).`;
        }
        await loadNearby();
      } catch (err) {
        if (statusEl) {
          statusEl.innerHTML = `<i class="fas fa-exclamation-triangle text-warning"></i> ${esc(err.message)}`;
        }
        if (window.app) window.app.showToast('Location Unavailable', err.message, 'warning');
      } finally {
        useGpsBtn.disabled = false;
        useGpsBtn.innerHTML = '<i class="fas fa-location-arrow"></i> Use My Location';
      }
    });
  }

  [catSelect, radiusSelect, searchInput].forEach((el) => {
    if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', loadNearby);
  });

  await loadNearby();
});
