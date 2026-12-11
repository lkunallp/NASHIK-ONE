/**
 * Nashik One — Separated Demonstration Data Store
 * Used ONLY for domain workflows whose backend REST endpoints are not yet implemented
 * (Complaints, Department Queue, Super-Admin Oversight, Smart City Services, AI Triage).
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'nashik_one_demo_v1';

  const SEED = {
    complaints: [
      {
        id: 'NSK-2026-1042',
        title: 'Water pipeline leakage near Panchavati Ramkund Ghat',
        category: 'Water Supply',
        department: 'Water Works & Supply',
        ward: 'Ward 12 - Panchavati',
        location: 'Near Ramkund Main Entrance, Panchavati, Nashik',
        severity: 'high',
        status: 'in_progress',
        citizenName: 'Aarav Deshmukh',
        citizenEmail: 'citizen@nashik.gov.in',
        createdAt: '2026-12-02T09:15:00Z',
        updatedAt: '2026-12-04T11:30:00Z',
        description: 'Continuous treated water leakage from main distribution valve causing waterlogging near pedestrian steps.',
        ai: {
          classification: 'Infrastructure / Potable Water Distribution Leak',
          severity: 'High (Urgent)',
          recommendedDepartment: 'Water Works & Supply',
          confidence: '94%',
          explanation: 'High pedestrian density zone (Simhastha Ramkund corridor) with active potable water loss and slip hazard.',
          nextActions: [
            'Dispatch Ward 12 valve maintenance crew within 4 hours',
            'Isolate secondary feeder line during repair window',
            'Verify pressure restoration and notify citizen',
          ],
        },
        timeline: [
          { status: 'pending', note: 'Complaint registered via Nashik One Citizen Portal.', actor: 'Aarav Deshmukh', time: '2026-12-02 09:15' },
          { status: 'in_progress', note: 'Assigned to Junior Engineer (Ward 12) for valve inspection.', actor: 'Water Works Desk', time: '2026-12-03 14:20' },
        ],
      },
      {
        id: 'NSK-2026-1039',
        title: 'Streetlight outage on Gangapur Road College Circle',
        category: 'Street Lighting',
        department: 'Electrical & Streetlights',
        ward: 'Ward 07 - Gangapur',
        location: 'College Road Junction, Gangapur Road, Nashik',
        severity: 'medium',
        status: 'pending',
        citizenName: 'Aarav Deshmukh',
        citizenEmail: 'citizen@nashik.gov.in',
        createdAt: '2026-12-03T18:45:00Z',
        updatedAt: '2026-12-03T18:45:00Z',
        description: 'Four consecutive LED poles near the pedestrian crossing have been dark for two nights.',
        ai: {
          classification: 'Public Safety / Feeder Circuit Outage',
          severity: 'Medium',
          recommendedDepartment: 'Electrical & Streetlights',
          confidence: '91%',
          explanation: 'Multi-pole outage indicates feeder timer or MCB trip rather than single luminaire failure.',
          nextActions: [
            'Inspect Ward 07 feeder pillar #14',
            'Test twilight relay and replace faulted MCB',
          ],
        },
        timeline: [
          { status: 'pending', note: 'Complaint submitted and queued for Electrical Department.', actor: 'System', time: '2026-12-03 18:45' },
        ],
      },
      {
        id: 'NSK-2026-1031',
        title: 'Solid waste collection missed at Indira Nagar Sector B',
        category: 'Sanitation',
        department: 'Solid Waste Management',
        ward: 'Ward 21 - Indira Nagar',
        location: 'Sector B, Near Jogging Track, Indira Nagar, Nashik',
        severity: 'low',
        status: 'resolved',
        citizenName: 'Meera Kulkarni',
        citizenEmail: 'meera.k@nashik.in',
        createdAt: '2026-11-28T07:30:00Z',
        updatedAt: '2026-11-29T16:10:00Z',
        description: 'Morning Ghantagadi collection vehicle skipped Lane 4 due to road repair.',
        ai: {
          classification: 'Sanitation / Route Deviation',
          severity: 'Low',
          recommendedDepartment: 'Solid Waste Management',
          confidence: '96%',
          explanation: 'Localized missed pickup requiring route rerouting.',
          nextActions: ['Assign backup mini-tipper for afternoon clearance'],
        },
        timeline: [
          { status: 'pending', note: 'Complaint logged.', actor: 'Meera Kulkarni', time: '2026-11-28 07:30' },
          { status: 'in_progress', note: 'Backup collection van dispatched.', actor: 'SWM Supervisor', time: '2026-11-28 11:00' },
          { status: 'resolved', note: 'Waste cleared and normal morning schedule restored.', actor: 'SWM Supervisor', time: '2026-11-29 16:10' },
        ],
      },
      {
        id: 'NSK-2026-1025',
        title: 'Pothole & storm drain cover damage near CBS Bus Stand',
        category: 'Roads & Traffic',
        department: 'Public Works (PWD)',
        ward: 'Ward 14 - CBS Central',
        location: 'Central Bus Stand Gate 2, Nashik',
        severity: 'critical',
        status: 'in_progress',
        citizenName: 'Rohan Joshi',
        citizenEmail: 'rohan.j@nashik.in',
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-04T09:05:00Z',
        description: 'Broken RCC drain slab at bus exit bay creating severe traffic bottleneck and commuter hazard.',
        ai: {
          classification: 'Road Hazard / Structural Drain Failure',
          severity: 'Critical',
          recommendedDepartment: 'Public Works (PWD)',
          confidence: '97%',
          explanation: 'High-volume transit hub (CBS) with immediate vehicle & pedestrian safety risk.',
          nextActions: [
            'Place reflective safety barricades immediately',
            'Schedule overnight precast RCC slab replacement',
          ],
        },
        timeline: [
          { status: 'pending', note: 'Flagged as Critical by AI Triage.', actor: 'System', time: '2026-12-01 10:00' },
          { status: 'in_progress', note: 'Barricades placed; precast slab ordered.', actor: 'PWD Ward 14 Engineer', time: '2026-12-04 09:05' },
        ],
      },
    ],

    departments: [
      { id: 'dept-1', name: 'Water Works & Supply', head: 'Er. S. Patwardhan', slaHours: 24, activeTickets: 14, resolutionRate: 92 },
      { id: 'dept-2', name: 'Public Works (PWD)', head: 'Er. V. Deshpande', slaHours: 48, activeTickets: 19, resolutionRate: 86 },
      { id: 'dept-3', name: 'Electrical & Streetlights', head: 'Er. R. Mahajan', slaHours: 24, activeTickets: 9, resolutionRate: 94 },
      { id: 'dept-4', name: 'Solid Waste Management', head: 'Dr. P. Shinde', slaHours: 12, activeTickets: 7, resolutionRate: 97 },
      { id: 'dept-5', name: 'Simhastha 2027 Cell', head: 'IAS K. Nimbalkar', slaHours: 6, activeTickets: 5, resolutionRate: 98 },
    ],

    users: [
      { id: 'u-1', name: 'Aarav Deshmukh', email: 'citizen@nashik.gov.in', role: 'citizen', status: 'active', ward: 'Ward 12' },
      { id: 'u-2', name: 'Er. S. Patwardhan', email: 'water.dept@nashik.gov.in', role: 'department', status: 'active', ward: 'Water Works' },
      { id: 'u-3', name: 'Commissioner Admin', email: 'admin@nashik.gov.in', role: 'super_admin', status: 'active', ward: 'HQ' },
      { id: 'u-4', name: 'Meera Kulkarni', email: 'meera.k@nashik.in', role: 'citizen', status: 'active', ward: 'Ward 21' },
    ],

    notifications: [
      { id: 'n-1', title: 'Complaint NSK-2026-1042 Updated', message: 'Assigned to Junior Engineer (Ward 12) for valve inspection.', type: 'info', read: false, time: '2 hours ago' },
      { id: 'n-2', title: 'Simhastha 2027 Advisory', message: 'Panchavati Sector 2 shuttle corridor trial runs scheduled this Sunday 06:00–11:00.', type: 'warning', read: false, time: '1 day ago' },
      { id: 'n-3', title: 'Complaint NSK-2026-1031 Resolved', message: 'Solid waste clearance confirmed in Indira Nagar Sector B.', type: 'success', read: true, time: '5 days ago' },
    ],

    services: [
      { id: 'srv-1', category: 'bus', title: 'Citilinc Route 101 — CBS to Panchavati & Tapovan', status: 'Operational (Every 10 mins)', location: 'Central Bus Stand → Ramkund → Tapovan', details: 'Electric AC & standard buses operating 05:30 to 23:00. UPI & Nashik One Smart Card accepted.' },
      { id: 'srv-2', category: 'transport', title: 'Nashik Road Railway Station Feeder Shuttle', status: 'Active (Every 15 mins)', location: 'Nashik Road Station → Dwarka → CBS', details: 'Dedicated express feeder connecting mainline trains to city center and Simhastha transit hubs.' },
      { id: 'srv-3', category: 'parking', title: 'Smart Multi-Level Parking — Saraf Bazar / Ramkund', status: '142 / 320 Slots Available', location: 'Near Gadge Maharaj Bridge, Panchavati', details: 'ANPR automated entry, digital tariff display, dedicated EV & accessible bays.' },
      { id: 'srv-4', category: 'ev', title: 'MSEDCL / NMC Fast EV Charging Hub — Gangapur Road', status: '4 / 6 Chargers Free (60kW DC)', location: 'Near Kusumagraj Smarak, Gangapur Road', details: 'CCS2 & Type-2 connectors available 24×7 with dynamic load balancing.' },
      { id: 'srv-5', category: 'hotels', title: 'Verified Simhastha Pilgrim & Tourist Accommodation', status: '84 Verified Properties Listed', location: 'Panchavati, Trimbak Road, Nashik Road', details: 'NMC-inspected hotels, dharamshalas, and homestays with transparent tariff caps.' },
      { id: 'srv-6', category: 'emergency', title: 'Integrated Command & Emergency Response (112)', status: '24×7 Active Dispatch', location: 'NMC Smart City Command Center, Rajiv Gandhi Bhavan', details: 'Police (112), Ambulance (108), Fire Brigade (101), Disaster Cell & Women Helpline (1091).' },
      { id: 'srv-7', category: 'simhastha', title: 'Simhastha Kumbh 2027 — Sadhugram & Shahi Snan Portal', status: 'Phase 1 Readiness Active', location: 'Tapovan, Ramkund, Trimbakeshwar Corridor', details: 'Crowd density advisories, medical camp locator, lost-and-found desk, and multilingual assistance.' },
      { id: 'srv-8', category: 'destinations', title: 'Panchavati & Ramkund Heritage Trail', status: 'Open Daily • Sacred Precinct', location: 'Godavari Riverfront, Panchavati, Nashik', details: 'Explore Ramkund, Kalaram Mandir, Sita Gufa, and Kapaleshwar Temple via pedestrian-friendly heritage walkways.' },
      { id: 'srv-9', category: 'destinations', title: 'Trimbakeshwar Jyotirlinga & Anjaneri Hills', status: 'Open Daily • 28 km from CBS', location: 'Trimbakeshwar Road, Nashik District', details: 'Ancient Shiva Jyotirlinga shrine nestled beneath Brahmagiri and Anjaneri hills with direct Citilinc & MSRTC shuttles.' },
    ],

    destinations: [
      {
        id: 'dest-panchavati',
        theme: 'heritage',
        image: 'assets/images/destinations/panchavati-ramkund.webp',
        badge: 'Sacred Heritage',
        title: 'Panchavati & Ramkund Ghats',
        zone: 'Ward 12 • Godavari Riverfront',
        summary: 'Historic riverside ghats, Kalaram Mandir, Sita Gufa, and the heart of Simhastha Kumbh traditions.',
        bestTime: 'October – March (05:30 AM – 09:00 PM)',
        transit: 'Citilinc transit corridor via CBS • Saraf Bazar precinct',
        tips: 'Use designated footwear stands near Ramkund; pedestrian access recommended during peak hours.',
      },
      {
        id: 'dest-trimbak',
        theme: 'nature',
        image: 'assets/images/destinations/trimbakeshwar-temple.webp',
        badge: 'Spiritual & Hills',
        title: 'Trimbakeshwar & Anjaneri',
        zone: 'Trimbakeshwar Corridor • 28 km',
        summary: 'One of India’s twelve Jyotirlingas framed by Brahmagiri peaks, Kushavarta Kund, and Sahyadri trails.',
        bestTime: 'Monsoon & Winter (06:00 AM – 08:30 PM)',
        transit: 'Trimbakeshwar Road highway corridor from Nashik CBS',
        tips: 'Plan early morning darshan on Mondays and Shravan weekends; carry rain gear during July–September.',
      },
      {
        id: 'dest-vineyards',
        theme: 'wine',
        image: 'assets/images/destinations/nashik-vineyards.webp',
        badge: 'Agri & Culinary',
        title: 'Nashik Vineyard & Gangapur Valley',
        zone: 'Gangapur Dam Road • West Nashik',
        summary: 'India’s Wine Capital featuring scenic vineyard estates, Gangapur Dam backwaters, and amphitheaters.',
        bestTime: 'November – February (Harvest Season)',
        transit: 'Gangapur Road west corridor • Local cab & private access',
        tips: 'Combine morning Gangapur Dam visit with afternoon vineyard tours; pre-book weekend visits.',
      },
      {
        id: 'dest-pandavleni',
        theme: 'caves',
        image: 'assets/images/destinations/pandavleni-caves.webp',
        badge: 'Ancient Caves',
        title: 'Pandavleni Caves & Phalke Smarak',
        zone: 'Pathardi Phata • Mumbai-Agra Hwy',
        summary: '24 rock-cut Hinayana Buddhist caves (1st century BCE – 3rd century CE) overlooking the Nashik valley.',
        bestTime: 'Year-round (08:00 AM – 05:30 PM)',
        transit: 'Mumbai-Agra Highway corridor • Foot-of-hill access',
        tips: 'Climb ~250 stone steps early morning for cooler weather and panoramic views of Nashik city.',
      },
    ],

    activityLogs: [
      { id: 'log-1', actor: 'Water Works Desk', action: 'Updated complaint NSK-2026-1042 status to In Progress', time: '2026-12-04 11:30' },
      { id: 'log-2', actor: 'PWD Ward 14 Engineer', action: 'Added safety barricade update on NSK-2026-1025', time: '2026-12-04 09:05' },
      { id: 'log-3', actor: 'AI Triage Engine (Demo)', action: 'Classified 4 incoming civic reports with 94.5% avg confidence', time: '2026-12-03 18:46' },
      { id: 'log-4', actor: 'Commissioner Admin', action: 'Verified Simhastha 2027 Cell SLA threshold (6 hours)', time: '2026-12-02 15:10' },
    ],
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED));
    return JSON.parse(JSON.stringify(SEED));
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function analyzeComplaintText(title, description, category) {
    const text = `${title} ${description} ${category}`.toLowerCase();
    let department = 'Public Works (PWD)';
    let severity = 'medium';
    let classification = 'General Civic Infrastructure';

    if (text.includes('water') || text.includes('leak') || text.includes('pipe')) {
      department = 'Water Works & Supply';
      severity = text.includes('burst') || text.includes('flood') || text.includes('ramkund') ? 'high' : 'medium';
      classification = 'Potable Water Distribution / Leakage';
    } else if (text.includes('light') || text.includes('electric') || text.includes('pole')) {
      department = 'Electrical & Streetlights';
      severity = 'medium';
      classification = 'Public Street Lighting / Feeder Fault';
    } else if (text.includes('garbage') || text.includes('waste') || text.includes('clean') || text.includes('sanitation')) {
      department = 'Solid Waste Management';
      severity = 'low';
      classification = 'Sanitation & Waste Collection';
    } else if (text.includes('kumbh') || text.includes('simhastha') || text.includes('ghat') || text.includes('crowd')) {
      department = 'Simhastha 2027 Cell';
      severity = 'high';
      classification = 'Simhastha 2027 Pilgrim Corridor Support';
    } else if (text.includes('accident') || text.includes('fire') || text.includes('collapse') || text.includes('drain')) {
      department = 'Public Works (PWD)';
      severity = 'critical';
      classification = 'Critical Road / Structural Safety Hazard';
    }

    return {
      classification,
      severity: severity.charAt(0).toUpperCase() + severity.slice(1),
      severityKey: severity,
      recommendedDepartment: department,
      confidence: '92% (Demo)',
      explanation: `Automated keyword & civic-zone triage matched "${classification}" and routed to ${department}.`,
      nextActions: [
        `Route ticket to ${department} ward engineer`,
        `Acknowledge citizen receipt with SLA tracking ID`,
        `Verify on-site resolution with photo confirmation`,
      ],
    };
  }

  global.DemoStore = {
    getState: loadState,
    reset: () => { saveState(SEED); return loadState(); },
    getComplaints: () => loadState().complaints,
    getComplaintById: (id) => loadState().complaints.find((c) => c.id === id) || null,
    addComplaint: (payload) => {
      const state = loadState();
      const ai = analyzeComplaintText(payload.title, payload.description, payload.category);
      const id = `NSK-2026-${1043 + state.complaints.length}`;
      const now = new Date().toISOString();
      const record = {
        id,
        title: payload.title,
        category: payload.category,
        department: payload.department || ai.recommendedDepartment,
        ward: payload.ward || 'Ward 12 - Panchavati',
        location: payload.location,
        severity: payload.severity || ai.severityKey,
        status: 'pending',
        citizenName: payload.citizenName || 'Citizen User',
        citizenEmail: payload.citizenEmail || 'citizen@nashik.gov.in',
        createdAt: now,
        updatedAt: now,
        description: payload.description,
        ai,
        timeline: [
          { status: 'pending', note: 'Complaint registered via Nashik One Citizen Portal.', actor: payload.citizenName || 'Citizen', time: now.slice(0, 16).replace('T', ' ') },
        ],
      };
      state.complaints.unshift(record);
      state.activityLogs.unshift({ id: `log-${Date.now()}`, actor: record.citizenName, action: `Registered ${id}: ${record.title}`, time: now.slice(0, 16).replace('T', ' ') });
      saveState(state);
      return record;
    },
    updateComplaintStatus: (id, status, note, actor) => {
      const state = loadState();
      const item = state.complaints.find((c) => c.id === id);
      if (!item) return null;
      const now = new Date().toISOString();
      item.status = status;
      item.updatedAt = now;
      item.timeline.push({ status, note: note || `Status updated to ${status}`, actor: actor || 'Department Officer', time: now.slice(0, 16).replace('T', ' ') });
      state.activityLogs.unshift({ id: `log-${Date.now()}`, actor: actor || 'Department Officer', action: `Updated ${id} -> ${status}`, time: now.slice(0, 16).replace('T', ' ') });
      saveState(state);
      return item;
    },
    reassignComplaint: (id, department, actor) => {
      const state = loadState();
      const item = state.complaints.find((c) => c.id === id);
      if (!item) return null;
      const now = new Date().toISOString();
      item.department = department;
      item.updatedAt = now;
      item.timeline.push({ status: item.status, note: `Reassigned to ${department}`, actor: actor || 'Super Admin', time: now.slice(0, 16).replace('T', ' ') });
      state.activityLogs.unshift({ id: `log-${Date.now()}`, actor: actor || 'Super Admin', action: `Reassigned ${id} to ${department}`, time: now.slice(0, 16).replace('T', ' ') });
      saveState(state);
      return item;
    },
    getDepartments: () => loadState().departments,
    addDepartment: (dept) => {
      const state = loadState();
      state.departments.push({ id: `dept-${Date.now()}`, activeTickets: 0, resolutionRate: 100, ...dept });
      saveState(state);
      return state.departments;
    },
    getUsers: () => loadState().users,
    toggleUserStatus: (id) => {
      const state = loadState();
      const u = state.users.find((x) => x.id === id);
      if (u) u.status = u.status === 'active' ? 'suspended' : 'active';
      saveState(state);
      return u;
    },
    getNotifications: () => loadState().notifications,
    markAllNotificationsRead: () => {
      const state = loadState();
      state.notifications.forEach((n) => { n.read = true; });
      saveState(state);
      return state.notifications;
    },
    getServices: () => loadState().services,
    getDestinations: () => SEED.destinations,
    getActivityLogs: () => loadState().activityLogs,
    analyzeComplaintText,
  };
})(window);
