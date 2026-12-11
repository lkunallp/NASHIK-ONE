/**
 * Nashik One — Public Landing Page Controller
 * Handles hero discovery search, auth-aware navbar action, destination cards, and 6 Smart City service cards.
 */
document.addEventListener('DOMContentLoaded', () => {
  const esc = (v) => (window.app ? window.app.escapeHtml(v) : String(v ?? ''));

  // Auth-aware header action
  const authBtn = document.getElementById('public-auth-action');
  const user = window.api && window.api.getStoredUser();
  if (authBtn && user) {
    const target = window.NASHIK_CONFIG ? window.NASHIK_CONFIG.getHomeForRole(user.role) : 'dashboard.html';
    authBtn.href = target;
    authBtn.innerHTML = `<i class="fas fa-user-circle"></i> ${esc((user.fullName || user.name || 'Portal').split(' ')[0])}`;
  }

  // Hero Discovery Search
  const searchForm = document.getElementById('hero-discover-form');
  const searchInput = document.getElementById('hero-discover-input');
  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      window.location.href = q ? `services.html?q=${encodeURIComponent(q)}` : 'services.html';
    });
  }

  // Curated Nashik Destinations with photographic cards
  const destGrid = document.getElementById('destinations-grid');
  if (destGrid && window.DemoStore) {
    const destinations = window.DemoStore.getDestinations();
    destGrid.innerHTML = destinations.map((d) => `
      <div class="col-md-6 col-lg-3">
        <article class="card dest-card h-100">
          <div class="dest-card__media">
            <img src="${esc(d.image)}" alt="${esc(d.title)}" class="dest-card__img" loading="lazy" width="800" height="500" />
            <div class="dest-card__media-overlay">
              <span class="badge" style="background:rgba(217,155,54,0.92);color:#142D4E;align-self:flex-start;">${esc(d.badge)}</span>
              <div>
                <div class="text-xs" style="color:rgba(255,255,255,0.88);"><i class="fas fa-map-marker-alt"></i> ${esc(d.zone)}</div>
                <h4 class="m-0" style="color:#fff;">${esc(d.title)}</h4>
              </div>
            </div>
          </div>
          <div class="dest-card__body">
            <p class="text-sm text-muted mb-3">${esc(d.summary)}</p>
            <button type="button" class="btn btn-outline btn-sm w-100" data-dest-id="${esc(d.id)}">
              <i class="fas fa-compass"></i> Explore Destination
            </button>
          </div>
        </article>
      </div>
    `).join('');

    destGrid.querySelectorAll('[data-dest-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = destinations.find((x) => x.id === btn.dataset.destId);
        if (!dest || !window.app) return;
        window.app.openModal(dest.title, `
          <div class="mb-3"><span class="badge badge-primary">${esc(dest.badge)}</span> <span class="text-xs text-muted ms-2">${esc(dest.zone)}</span></div>
          <p class="mb-3">${esc(dest.summary)}</p>
          <p class="text-sm mb-2"><strong>Best Time to Visit:</strong> ${esc(dest.bestTime)}</p>
          <p class="text-sm mb-2"><strong>Corridor &amp; Access:</strong> ${esc(dest.transit)}</p>
          <p class="text-sm text-muted mb-4"><strong>Visitor Advisory:</strong> ${esc(dest.tips)}</p>
          <div class="d-flex justify-content-end gap-2">
            <a href="services.html?q=${encodeURIComponent(dest.title.split(' ')[0])}" class="btn btn-outline btn-sm">Related Services</a>
            <button type="button" class="btn btn-primary btn-sm" id="dest-modal-close">Close</button>
          </div>
        `);
        document.getElementById('dest-modal-close').addEventListener('click', () => window.app.closeModal());
      });
    });
  }

  // 6 Photographic Smart City Service Cards (no invented live telemetry)
  const srvGrid = document.getElementById('public-services-grid');
  if (srvGrid) {
    const cards = [
      {
        title: 'Nashik Citilinc Transport',
        icon: 'fa-bus',
        image: 'assets/images/services/citilinc-transport.webp',
        desc: 'City bus corridors and multimodal transit guidance. Live schedules pending transit feed integration.',
        href: 'services.html?cat=bus',
        cta: 'View Transit Info',
      },
      {
        title: 'EV Charging',
        icon: 'fa-charging-station',
        image: 'assets/images/services/ev-charging.webp',
        desc: 'Public EV charging corridor directory. Live charger availability coming soon.',
        href: 'services.html?cat=ev',
        cta: 'Explore EV Hubs',
      },
      {
        title: 'Smart Parking',
        icon: 'fa-parking',
        image: 'assets/images/services/smart-parking.webp',
        desc: 'Municipal parking zones near Panchavati and CBS. Real-time bay counts pending sensor integration.',
        href: 'services.html?cat=parking',
        cta: 'Parking Directory',
      },
      {
        title: 'Civic Complaints',
        icon: 'fa-file-signature',
        image: 'assets/images/services/civic-infrastructure.webp',
        desc: 'Report water, road, streetlight, and sanitation issues directly to NMC departments.',
        href: 'new-complaint.html',
        cta: 'Report Issue',
      },
      {
        title: 'Hotels & Accommodation',
        icon: 'fa-hotel',
        image: 'assets/images/services/accommodation.webp',
        desc: 'Simhastha & visitor stay guidance across Panchavati, Trimbak Road, and Nashik Road.',
        href: 'services.html?cat=hotels',
        cta: 'Browse Stays',
      },
      {
        title: 'Emergency Assistance',
        icon: 'fa-ambulance',
        image: 'assets/images/services/emergency-response.webp',
        desc: 'Verified 24×7 Police (112), Ambulance (108), Fire (101), and Women Helpline (1091).',
        href: 'services.html?cat=emergency',
        cta: 'Emergency Contacts',
      },
    ];

    srvGrid.innerHTML = cards.map((c) => `
      <div class="col-md-6 col-lg-4">
        <article class="service-photo-card h-100">
          <img src="${esc(c.image)}" alt="${esc(c.title)}" class="service-photo-card__img" loading="lazy" width="800" height="500" />
          <div class="service-photo-card__overlay"></div>
          <div class="service-photo-card__body">
            <div class="d-flex align-items-center gap-2 mb-2">
              <span class="badge" style="background:rgba(217,155,54,0.92);color:#142D4E;"><i class="fas ${esc(c.icon)}"></i></span>
              <h4 class="m-0" style="color:#FFFFFF;">${esc(c.title)}</h4>
            </div>
            <p class="text-sm mb-3" style="color:#E2E8F0;">${esc(c.desc)}</p>
            <a href="${esc(c.href)}" class="btn btn-outline btn-sm" style="color:#FFFFFF;border-color:rgba(255,255,255,0.45);">
              ${esc(c.cta)} <i class="fas fa-arrow-right"></i>
            </a>
          </div>
        </article>
      </div>
    `).join('');
  }
});
