/**
 * Nashik One — Google Maps Integration & Graceful Fallback Utility
 * Uses window.NASHIK_CONFIG.GOOGLE_MAPS_API_KEY only when explicitly configured.
 */
(function (global) {
  'use strict';

  let mapsLoadPromise = null;

  function getApiKey() {
    const key = global.NASHIK_CONFIG && global.NASHIK_CONFIG.GOOGLE_MAPS_API_KEY;
    return key && String(key).trim() ? String(key).trim() : null;
  }

  function isConfigured() {
    return Boolean(getApiKey());
  }

  function loadGoogleMaps() {
    const key = getApiKey();
    if (!key) {
      return Promise.reject(new Error('Google Maps API key is not configured.'));
    }
    if (global.google && global.google.maps) {
      return Promise.resolve(global.google.maps);
    }
    if (mapsLoadPromise) return mapsLoadPromise;

    mapsLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (global.google && global.google.maps) {
          resolve(global.google.maps);
        } else {
          reject(new Error('Google Maps failed to initialize.'));
        }
      };
      script.onerror = () => reject(new Error('Failed to load Google Maps JavaScript API.'));
      document.head.appendChild(script);
    });
    return mapsLoadPromise;
  }

  function renderFallback(containerEl, { center, markers = [], title = 'Embedded Map Unavailable' } = {}) {
    if (!containerEl) return;
    const esc = (v) => (global.app ? global.app.escapeHtml(v) : String(v ?? ''));
    const hasCenter = global.NashikLocation && center && global.NashikLocation.validateCoordinates(center.lat, center.lng);
    const dirUrl = hasCenter ? global.NashikLocation.buildDirectionsUrl(center) : null;

    containerEl.innerHTML = `
      <div class="p-4 text-center" style="background: var(--bg-soft, #f8fafc); border: 1px dashed var(--border); border-radius: 8px;">
        <i class="fas fa-map-marked-alt fs-2 text-muted mb-2"></i>
        <h4 class="mb-1">${esc(title)}</h4>
        <p class="text-sm text-muted mb-3">
          Embedded interactive Google Maps is currently unavailable (browser Maps API key not configured).
          You can still discover nearby services by distance and open external Google Maps directions.
        </p>
        ${hasCenter ? `<div class="text-xs font-bold mb-2">Active Reference Point: ${Number(center.lat).toFixed(4)}, ${Number(center.lng).toFixed(4)}</div>` : ''}
        <div class="d-flex flex-wrap justify-content-center gap-2">
          ${dirUrl ? `<a href="${esc(dirUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm"><i class="fas fa-external-link-alt"></i> Open Area in Google Maps</a>` : ''}
          <span class="badge badge-neutral">${markers.length} geo-tagged record(s)</span>
        </div>
      </div>
    `;
  }

  async function renderMap(containerEl, { center = { lat: 19.9975, lng: 73.7898 }, zoom = 13, markers = [], onSelectLocation } = {}) {
    if (!containerEl) return { mode: 'none' };
    if (!isConfigured()) {
      renderFallback(containerEl, { center, markers });
      return { mode: 'fallback' };
    }

    try {
      const maps = await loadGoogleMaps();
      const map = new maps.Map(containerEl, { center, zoom });
      const infoWindow = new maps.InfoWindow();

      markers.forEach((m) => {
        if (!global.NashikLocation.validateCoordinates(m.lat, m.lng)) return;
        const marker = new maps.Marker({
          position: { lat: Number(m.lat), lng: Number(m.lng) },
          map,
          title: m.name || '',
        });
        marker.addListener('click', () => {
          const esc = (v) => (global.app ? global.app.escapeHtml(v) : String(v ?? ''));
          infoWindow.setContent(`<div><strong>${esc(m.name)}</strong><br/><small>${esc(m.address || m.area || '')}</small></div>`);
          infoWindow.open(map, marker);
        });
      });

      if (typeof onSelectLocation === 'function') {
        map.addListener('click', (e) => {
          onSelectLocation({
            lat: Number(e.latLng.lat().toFixed(6)),
            lng: Number(e.latLng.lng().toFixed(6)),
          });
        });
      }
      return { mode: 'live', map };
    } catch {
      renderFallback(containerEl, { center, markers });
      return { mode: 'fallback' };
    }
  }

  global.NashikMaps = {
    isConfigured,
    renderMap,
    renderFallback,
  };
})(window);
