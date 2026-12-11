/**
 * Nashik One — Smart City Services Modules Controller
 * Powers bus-services.html, bus-route-details.html, hotels.html, hotel-details.html,
 * parking.html, ev-charging.html, emergency-services.html, and simhastha.html.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));
  const VERIFY_BADGE = {
    verified: 'badge-success',
    live: 'badge-info',
    provisional: 'badge-warning',
    unverified: 'badge-neutral',
    unavailable: 'badge-danger',
  };

  function statusBadge(status, isLive) {
    const cls = VERIFY_BADGE[status] || 'badge-neutral';
    return `<span class="badge ${cls} text-uppercase">${esc(status || 'provisional')}</span>` +
      `<span class="badge badge-neutral text-uppercase">${isLive ? 'Live' : 'Static Info'}</span>`;
  }

  function directionsLink(item) {
    if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${item.lat},${item.lng}`)}`;
    }
    const q = [item.name || item.title, item.address, item.area, 'Nashik, Maharashtra']
      .filter(Boolean)
      .join(', ');
    return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
  }

  // 1. BUS SERVICES (bus-services.html)
  const busRoot = document.getElementById('bus-routes-grid');
  if (busRoot && window.api) {
    const qInput = document.getElementById('bus-search');
    const srcInput = document.getElementById('bus-source');
    const dstInput = document.getElementById('bus-destination');
    const stopsGrid = document.getElementById('bus-stops-grid');

    async function loadBus() {
      busRoot.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted">Loading Citilinc route directory...</div></div>`;
      try {
        const [rRes, sRes] = await Promise.all([
          window.api.getServiceList('bus/routes', {
            search: qInput?.value.trim(),
            source: srcInput?.value.trim(),
            destination: dstInput?.value.trim(),
            limit: 30,
          }),
          window.api.getServiceList('bus/stops', { search: qInput?.value.trim(), limit: 30 }),
        ]);
        const routes = Array.isArray(rRes?.data) ? rRes.data : [];
        const stops = Array.isArray(sRes?.data) ? sRes.data : [];

        busRoot.innerHTML = routes.length === 0
          ? `<div class="col-12"><div class="card text-center py-4 text-muted">No bus routes found matching your filters.</div></div>`
          : routes.map((r) => `
            <div class="col-md-6 col-lg-4">
              <div class="card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <span class="badge badge-primary">${esc(r.routeCode)}</span>
                    <div class="d-flex gap-1">${statusBadge(r.verificationStatus, r.isLive)}</div>
                  </div>
                  <h4 class="mb-1">${esc(r.name)}</h4>
                  <p class="text-sm text-muted mb-2">${esc(r.sourceStop)} &rarr; ${esc(r.destinationStop)}</p>
                  <p class="text-xs text-muted mb-2">
                    ${r.distanceKm ? `${r.distanceKm} km` : 'Distance unverified'} &bull;
                    ${r.estimatedDurationMin ? `~${r.estimatedDurationMin} min` : 'Duration unverified'}
                  </p>
                  <p class="text-xs text-muted mb-3">Source: ${esc(r.sourceAttribution)}</p>
                </div>
                <a href="bus-route-details.html?id=${encodeURIComponent(r.id)}" class="btn btn-outline btn-sm w-100">View Stops &amp; Schedules</a>
              </div>
            </div>
          `).join('');

        if (stopsGrid) {
          stopsGrid.innerHTML = stops.length === 0
            ? `<div class="col-12"><div class="card text-center py-4 text-muted">No bus stops recorded.</div></div>`
            : stops.map((st) => `
              <div class="col-md-6 col-lg-4">
                <div class="card">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <strong>${esc(st.name)}</strong>
                    ${statusBadge(st.verificationStatus, st.isLive)}
                  </div>
                  <div class="text-xs text-muted">${esc(st.area)}${st.address ? ` &bull; ${esc(st.address)}` : ''}</div>
                </div>
              </div>
            `).join('');
        }
      } catch (err) {
        busRoot.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to load bus directory: ${esc(err.message)}</div></div>`;
      }
    }

    [qInput, srcInput, dstInput].forEach((el) => {
      if (el) el.addEventListener('input', loadBus);
    });
    await loadBus();
  }

  // 2. BUS ROUTE DETAILS (bus-route-details.html)
  const routeDetailRoot = document.getElementById('bus-route-detail-root');
  if (routeDetailRoot && window.api) {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) {
      routeDetailRoot.innerHTML = `<div class="card text-center py-4"><h4>No route specified</h4><a href="bus-services.html" class="btn btn-primary btn-sm mt-2">Back to Bus Directory</a></div>`;
    } else {
      try {
        const res = await window.api.getServiceDetail('bus/routes', id);
        const route = res?.data?.route;
        if (!route) throw new Error('Route not found.');
        routeDetailRoot.innerHTML = `
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
            <div>
              <div class="d-flex gap-2 mb-2"><span class="badge badge-primary">${esc(route.routeCode)}</span>${statusBadge(route.verificationStatus, route.isLive)}</div>
              <h2 class="m-0">${esc(route.name)}</h2>
              <p class="text-sm text-muted m-0">${esc(route.sourceStop)} &rarr; ${esc(route.destinationStop)}</p>
            </div>
            <a href="bus-services.html" class="btn btn-outline btn-sm">&larr; All Routes</a>
          </div>
          <div class="demo-banner mb-4"><span><i class="fas fa-info-circle"></i> <strong>Information-Only Schedule:</strong> Real-time bus GPS tracking and online ticket booking are not connected.</span></div>
          <div class="row g-4">
            <div class="col-lg-6"><div class="card"><h4>Route Stops</h4>${route.stops?.length ? route.stops.map((s) => `<div class="py-2" style="border-bottom:1px solid var(--border);"><strong>#${s.stopOrder} ${esc(s.name)}</strong><div class="text-xs text-muted">${esc(s.area)}</div></div>`).join('') : '<p class="text-sm text-muted m-0">No stops linked yet.</p>'}</div></div>
            <div class="col-lg-6"><div class="card"><h4>Schedules</h4>${route.schedules?.length ? route.schedules.map((sc) => `<div class="py-2" style="border-bottom:1px solid var(--border);"><strong>${esc(sc.departureTime)}</strong> (${esc(sc.direction)})<div class="text-xs text-muted">${esc(sc.operatingDays)}${sc.frequencyMin ? ` &bull; Every ${sc.frequencyMin} min` : ''}</div></div>`).join('') : '<p class="text-sm text-muted m-0">No verified schedule entries yet.</p>'}</div></div>
          </div>
        `;
      } catch (err) {
        routeDetailRoot.innerHTML = `<div class="card text-center py-4 text-danger"><h4>Unable to load route</h4><p class="text-sm">${esc(err.message)}</p><a href="bus-services.html" class="btn btn-outline btn-sm mt-2">Back</a></div>`;
      }
    }
  }

  // 3. HOTELS (hotels.html)
  const hotelsGrid = document.getElementById('hotels-grid');
  if (hotelsGrid && window.api) {
    const qInput = document.getElementById('hotel-search');
    const catSelect = document.getElementById('hotel-category');
    const areaInput = document.getElementById('hotel-area');

    async function loadHotels() {
      hotelsGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted">Loading accommodation directory...</div></div>`;
      try {
        const res = await window.api.getServiceList('hotels', {
          search: qInput?.value.trim(),
          category: catSelect?.value,
          area: areaInput?.value.trim(),
          limit: 30,
        });
        const items = Array.isArray(res?.data) ? res.data : [];
        hotelsGrid.innerHTML = items.length === 0
          ? `<div class="col-12"><div class="card text-center py-4 text-muted">No accommodation listings found.</div></div>`
          : items.map((h) => `
            <div class="col-md-6 col-lg-4">
              <div class="card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <span class="badge badge-info text-uppercase">${esc(h.category)}</span>
                    <div class="d-flex gap-1">${statusBadge(h.verificationStatus, h.isLive)}</div>
                  </div>
                  <h4 class="mb-1">${esc(h.name)}</h4>
                  <p class="text-xs text-muted mb-2"><i class="fas fa-map-marker-alt"></i> ${esc(h.area)} &bull; ${esc(h.address)}</p>
                  <p class="text-xs text-muted mb-3">Source: ${esc(h.sourceAttribution)}</p>
                </div>
                <a href="hotel-details.html?id=${encodeURIComponent(h.id)}" class="btn btn-outline btn-sm w-100">View Details</a>
              </div>
            </div>
          `).join('');
      } catch (err) {
        hotelsGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to load hotels: ${esc(err.message)}</div></div>`;
      }
    }

    [qInput, catSelect, areaInput].forEach((el) => {
      if (el) el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', loadHotels);
    });
    await loadHotels();
  }

  // 4. HOTEL DETAILS (hotel-details.html)
  const hotelDetailRoot = document.getElementById('hotel-detail-root');
  if (hotelDetailRoot && window.api) {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) {
      hotelDetailRoot.innerHTML = `<div class="card text-center py-4"><h4>No hotel specified</h4><a href="hotels.html" class="btn btn-primary btn-sm mt-2">Back</a></div>`;
    } else {
      try {
        const res = await window.api.getServiceDetail('hotels', id);
        const h = res?.data?.hotel;
        if (!h) throw new Error('Hotel not found.');
        const mapUrl = directionsLink(h);
        hotelDetailRoot.innerHTML = `
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
            <div>
              <div class="d-flex gap-2 mb-2"><span class="badge badge-info text-uppercase">${esc(h.category)}</span>${statusBadge(h.verificationStatus, h.isLive)}</div>
              <h2 class="m-0">${esc(h.name)}</h2>
              <p class="text-sm text-muted m-0">${esc(h.area)} &bull; ${esc(h.address)}</p>
            </div>
            <a href="hotels.html" class="btn btn-outline btn-sm">&larr; All Accommodation</a>
          </div>
          <div class="card">
            <p class="text-sm mb-2"><strong>Contact:</strong> ${h.contactPhone ? `<a href="tel:${esc(h.contactPhone)}">${esc(h.contactPhone)}</a>` : 'Not listed'}</p>
            <p class="text-sm mb-2"><strong>Amenities:</strong> ${Array.isArray(h.amenities) && h.amenities.length ? h.amenities.map(esc).join(', ') : 'Not listed'}</p>
            <p class="text-xs text-muted mb-3"><strong>Source:</strong> ${esc(h.sourceAttribution)}</p>
            <div class="d-flex flex-wrap gap-2">
              ${h.externalBookingUrl ? `<a href="${esc(h.externalBookingUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">External Provider Booking</a>` : '<span class="text-xs text-muted">Direct booking not integrated in Nashik One.</span>'}
              ${mapUrl ? `<a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Directions</a>` : ''}
            </div>
          </div>
        `;
      } catch (err) {
        hotelDetailRoot.innerHTML = `<div class="card text-center py-4 text-danger"><h4>Unable to load hotel</h4><p class="text-sm">${esc(err.message)}</p><a href="hotels.html" class="btn btn-outline btn-sm mt-2">Back</a></div>`;
      }
    }
  }

  // 5. PARKING (parking.html)
  const parkingGrid = document.getElementById('parking-grid');
  if (parkingGrid && window.api) {
    const qInput = document.getElementById('parking-search');
    const areaInput = document.getElementById('parking-area');

    async function loadParking() {
      parkingGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted">Loading parking locations...</div></div>`;
      try {
        const res = await window.api.getServiceList('parking', {
          search: qInput?.value.trim(),
          area: areaInput?.value.trim(),
          limit: 30,
        });
        const items = Array.isArray(res?.data) ? res.data : [];
        parkingGrid.innerHTML = items.length === 0
          ? `<div class="col-12"><div class="card text-center py-4 text-muted">No parking locations found.</div></div>`
          : items.map((p) => {
            const mapUrl = directionsLink(p);
            return `
              <div class="col-md-6 col-lg-4">
                <div class="card h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-2">${statusBadge(p.verificationStatus, p.isLive)}</div>
                    <h4 class="mb-1">${esc(p.name)}</h4>
                    <p class="text-xs text-muted mb-2"><i class="fas fa-map-marker-alt"></i> ${esc(p.area)} &bull; ${esc(p.address)}</p>
                    <p class="text-xs mb-1"><strong>Vehicles:</strong> ${Array.isArray(p.vehicleTypes) && p.vehicleTypes.length ? p.vehicleTypes.map(esc).join(', ') : 'Unspecified'}</p>
                    <p class="text-xs mb-1"><strong>Capacity:</strong> ${p.capacity ?? 'Unverified'} &bull; <strong>Hours:</strong> ${esc(p.operatingHours || 'Unverified')}</p>
                    <p class="text-xs text-muted mb-2"><strong>Fees:</strong> ${esc(p.feeInfo || 'Unverified')}</p>
                  </div>
                  ${mapUrl ? `<a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm w-100">Location &amp; Directions</a>` : ''}
                </div>
              </div>
            `;
          }).join('');
      } catch (err) {
        parkingGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to load parking directory: ${esc(err.message)}</div></div>`;
      }
    }

    [qInput, areaInput].forEach((el) => { if (el) el.addEventListener('input', loadParking); });
    await loadParking();
  }

  // 6. EV CHARGING (ev-charging.html)
  const evGrid = document.getElementById('ev-grid');
  if (evGrid && window.api) {
    const qInput = document.getElementById('ev-search');
    const areaInput = document.getElementById('ev-area');

    async function loadEv() {
      evGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted">Loading EV charging stations...</div></div>`;
      try {
        const res = await window.api.getServiceList('ev-charging', {
          search: qInput?.value.trim(),
          area: areaInput?.value.trim(),
          limit: 30,
        });
        const items = Array.isArray(res?.data) ? res.data : [];
        evGrid.innerHTML = items.length === 0
          ? `<div class="col-12"><div class="card text-center py-4 text-muted">No EV charging stations found.</div></div>`
          : items.map((st) => {
            const mapUrl = directionsLink(st);
            return `
              <div class="col-md-6 col-lg-4">
                <div class="card h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-2">${statusBadge(st.verificationStatus, st.isLive)}</div>
                    <h4 class="mb-1">${esc(st.name)}</h4>
                    <p class="text-xs text-muted mb-2">${esc(st.operatorName || 'Operator unlisted')} &bull; ${esc(st.area)}</p>
                    <p class="text-xs mb-1"><strong>Connectors:</strong> ${Array.isArray(st.connectorTypes) && st.connectorTypes.length ? st.connectorTypes.map(esc).join(', ') : 'Unspecified'}</p>
                    <p class="text-xs text-muted mb-2"><strong>Power:</strong> ${st.powerRatingKw ? `${st.powerRatingKw} kW` : 'Unverified'} &bull; <strong>Ports:</strong> ${st.connectorCount ?? 'Unverified'}</p>
                  </div>
                  ${mapUrl ? `<a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm w-100">Location &amp; Directions</a>` : ''}
                </div>
              </div>
            `;
          }).join('');
      } catch (err) {
        evGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to load EV stations: ${esc(err.message)}</div></div>`;
      }
    }

    [qInput, areaInput].forEach((el) => { if (el) el.addEventListener('input', loadEv); });
    await loadEv();
  }

  // 7. EMERGENCY SERVICES (emergency-services.html) — Never blocked by API failure!
  const emergencyGrid = document.getElementById('emergency-grid');
  if (emergencyGrid) {
    const FALLBACK_NATIONAL = [
      { name: 'National Emergency Response (ERSS)', category: 'helpline', contactNumber: '112', area: 'Nashik', operatingInfo: '24x7', sourceAttribution: 'Govt. of India', verificationStatus: 'verified', isLive: false },
      { name: 'Police Emergency Helpline', category: 'police', contactNumber: '100', area: 'Nashik', operatingInfo: '24x7', sourceAttribution: 'Govt. of India', verificationStatus: 'verified', isLive: false },
      { name: 'Fire Brigade Emergency', category: 'fire', contactNumber: '101', area: 'Nashik', operatingInfo: '24x7', sourceAttribution: 'Govt. of India', verificationStatus: 'verified', isLive: false },
      { name: 'Medical Ambulance (108)', category: 'ambulance', contactNumber: '108', area: 'Nashik', operatingInfo: '24x7', sourceAttribution: 'Govt. of Maharashtra', verificationStatus: 'verified', isLive: false },
    ];
    const catSelect = document.getElementById('emergency-category');
    const qInput = document.getElementById('emergency-search');
    const nearbyBtn = document.getElementById('emergency-nearby-btn');
    let userCoords = null;

    async function loadEmergency() {
      let items = [];
      try {
        const res = await window.api.getServiceList('emergency', {
          category: catSelect?.value,
          search: qInput?.value.trim(),
          limit: 50,
        });
        items = Array.isArray(res?.data) ? res.data : [];
      } catch {
        items = FALLBACK_NATIONAL.filter((e) => {
          const catOk = !catSelect?.value || catSelect.value === 'all' || e.category === catSelect.value;
          const qOk = !qInput?.value.trim() || `${e.name} ${e.contactNumber}`.toLowerCase().includes(qInput.value.trim().toLowerCase());
          return catOk && qOk;
        });
      }

      if (userCoords && window.NashikLocation) {
        items = items
          .map((item) => {
            const dist = window.NashikLocation.calculateDistance(
              userCoords.lat,
              userCoords.lng,
              item.lat,
              item.lng
            );
            return { ...item, _distKm: dist };
          })
          .sort((a, b) => (a._distKm ?? 99999) - (b._distKm ?? 99999));
      }

      emergencyGrid.innerHTML = items.length === 0
        ? `<div class="col-12"><div class="card text-center py-4 text-muted">No emergency services match your filter.</div></div>`
        : items.map((e) => {
          const mapUrl = directionsLink(e);
          const distText =
            e._distKm !== null && e._distKm !== undefined && window.NashikLocation
              ? window.NashikLocation.formatDistance(e._distKm)
              : null;
          return `
            <div class="col-md-6 col-lg-4">
              <div class="card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <span class="badge badge-danger text-uppercase">${esc(e.category)}</span>
                    <div class="d-flex gap-1">
                      ${distText ? `<span class="badge badge-primary">${esc(distText)}</span>` : ''}
                      <span class="badge badge-success text-uppercase">${esc(e.verificationStatus || 'verified')}</span>
                    </div>
                  </div>
                  <h4 class="mb-1">${esc(e.name)}</h4>
                  <p class="text-xs text-muted mb-2">${esc(e.area)}${e.address ? ` &bull; ${esc(e.address)}` : ''} &bull; ${esc(e.operatingInfo || '24x7')}</p>
                  <p class="text-xs text-muted mb-3">Source: ${esc(e.sourceAttribution)}</p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                  <a href="tel:${esc(e.contactNumber)}" class="btn btn-danger btn-sm flex-grow-1"><i class="fas fa-phone-alt"></i> Call ${esc(e.contactNumber)}</a>
                  ${mapUrl ? `<a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm"><i class="fas fa-directions"></i></a>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('');
    }

    if (nearbyBtn && window.NashikLocation) {
      nearbyBtn.addEventListener('click', async () => {
        nearbyBtn.disabled = true;
        nearbyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Locating...';
        try {
          userCoords = await window.NashikLocation.getCurrentPosition();
          if (window.app) {
            window.app.showToast('Location Ready', 'Sorting geo-tagged emergency stations by distance.', 'info');
          }
          await loadEmergency();
        } catch (err) {
          if (window.app) window.app.showToast('Location Unavailable', err.message, 'warning');
        } finally {
          nearbyBtn.disabled = false;
          nearbyBtn.innerHTML = '<i class="fas fa-location-arrow"></i> Find Nearby Emergency';
        }
      });
    }

    if (catSelect) catSelect.addEventListener('change', loadEmergency);
    if (qInput) qInput.addEventListener('input', loadEmergency);
    await loadEmergency();
  }

  // 8. SIMHASTHA 2027 FOUNDATION (simhastha.html)
  const simhasthaGrid = document.getElementById('simhastha-grid');
  if (simhasthaGrid && window.api) {
    const catSelect = document.getElementById('simhastha-category');
    const qInput = document.getElementById('simhastha-search');

    async function loadSimhastha() {
      simhasthaGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-muted">Loading Simhastha 2027 readiness categories...</div></div>`;
      try {
        const res = await window.api.getServiceList('simhastha', {
          category: catSelect?.value,
          search: qInput?.value.trim(),
          limit: 30,
        });
        const items = Array.isArray(res?.data) ? res.data : [];
        simhasthaGrid.innerHTML = items.length === 0
          ? `<div class="col-12"><div class="card text-center py-4 text-muted">No Simhastha 2027 records published yet. Official bathing dates and advisories will be linked once published by authorities.</div></div>`
          : items.map((s) => `
            <div class="col-md-6 col-lg-4">
              <div class="card h-100">
                <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <span class="badge badge-info text-uppercase">${esc(String(s.category).replace('_', ' '))}</span>
                  ${statusBadge(s.verificationStatus, s.isLive)}
                </div>
                <h4 class="mb-1">${esc(s.title)}</h4>
                <p class="text-sm text-muted mb-2">${esc(s.summary)}</p>
                ${s.details ? `<p class="text-xs text-muted mb-2">${esc(s.details)}</p>` : ''}
                <p class="text-xs text-muted m-0">Source: ${esc(s.sourceAttribution)}</p>
              </div>
            </div>
          `).join('');
      } catch (err) {
        simhasthaGrid.innerHTML = `<div class="col-12"><div class="card text-center py-4 text-danger">Unable to load Simhastha 2027 module: ${esc(err.message)}</div></div>`;
      }
    }

    if (catSelect) catSelect.addEventListener('change', loadSimhastha);
    if (qInput) qInput.addEventListener('input', loadSimhastha);
    await loadSimhastha();
  }
});
