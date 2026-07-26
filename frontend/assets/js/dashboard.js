document.addEventListener('app:ready', async () => {
  const statsContainer = document.getElementById('stats-container');
  const activityList = document.getElementById('recent-activity-list');
  const chartCanvas = document.getElementById('complaintsChart');
  
  if (!statsContainer || !activityList || !chartCanvas) return;
  
  try {
    const data = await window.api.getDashboardStats();
    
    // Render Stats
    statsContainer.innerHTML = `
      <div class="col-md-3 col-sm-6">
        <div class="card bg-primary text-inverse border-0">
          <h6 class="text-inverse opacity-75 m-0 mb-2">Total Complaints</h6>
          <h3 class="text-inverse m-0">${data.stats.totalComplaints}</h3>
        </div>
      </div>
      <div class="col-md-3 col-sm-6">
        <div class="card bg-success-light border-0">
          <h6 class="text-success m-0 mb-2">Resolved</h6>
          <h3 class="text-success m-0">${data.stats.resolved}</h3>
        </div>
      </div>
      <div class="col-md-3 col-sm-6">
        <div class="card bg-warning-light border-0">
          <h6 class="text-warning m-0 mb-2">Pending</h6>
          <h3 class="text-warning m-0">${data.stats.pending}</h3>
        </div>
      </div>
      <div class="col-md-3 col-sm-6">
        <div class="card bg-surface">
          <h6 class="text-muted m-0 mb-2">Avg Resolution Time</h6>
          <h3 class="text-main m-0">${data.stats.avgResolutionTime}</h3>
        </div>
      </div>
    `;
    
    // Render Recent Activity
    activityList.innerHTML = data.recentActivity.map(act => `
      <div class="d-flex justify-content-between align-items-center p-2 rounded hover-lift" style="background-color: var(--background);">
        <div>
          <h6 class="m-0 mb-1 text-sm font-medium">${act.action}</h6>
          <span class="text-xs text-primary">${act.id}</span>
        </div>
        <span class="text-xs text-muted">${act.time}</span>
      </div>
    `).join('');
    
    // Render Chart using Chart.js
    const ctx = chartCanvas.getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.chartData.map(d => d.month),
        datasets: [{
          label: 'Complaints',
          data: data.chartData.map(d => d.complaints),
          borderColor: '#2563EB',
          backgroundColor: 'rgba(37, 99, 235, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
    
  } catch (error) {
    statsContainer.innerHTML = `<div class="col-12"><div class="alert text-danger">Failed to load dashboard data.</div></div>`;
  }
});
