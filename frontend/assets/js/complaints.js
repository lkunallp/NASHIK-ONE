document.addEventListener('app:ready', async () => {
  const tableBody = document.getElementById('complaints-table-body');
  
  if (!tableBody) return;
  
  try {
    const response = await window.api.getComplaints();
    const complaints = response.data || [];
    
    if (complaints.length === 0) {
       tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No complaints found.</td></tr>`;
       return;
    }
    
    const getBadgeClass = (status) => {
      switch(status) {
        case 'resolved': return 'badge-success';
        case 'in_progress': return 'badge-warning';
        case 'rejected': return 'badge-danger';
        default: return 'badge-primary';
      }
    };
    
    tableBody.innerHTML = complaints.map(c => `
      <tr>
        <td class="font-medium text-primary">${c.id.substring(0, 8)}</td>
        <td>${c.title}</td>
        <td style="text-transform: capitalize;">${c.category}</td>
        <td class="text-muted text-sm">${new Date(c.createdAt).toLocaleDateString()}</td>
        <td><span class="badge ${getBadgeClass(c.status)}">${c.status.replace('_', ' ').toUpperCase()}</span></td>
        <td>
          <a href="/complaint-details.html?id=${c.id}" class="btn btn-outline" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">View</a>
        </td>
      </tr>
    `).join('');
    
  } catch (error) {
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">Error loading complaints.</td></tr>`;
  }
});
