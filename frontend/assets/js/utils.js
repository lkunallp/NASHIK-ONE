/**
 * Nashik One - Utility Functions
 * Reusable helper functions for the frontend.
 */

window.utils = {
  /**
   * Format a date string into a readable format.
   * @param {string} dateString - ISO Date string
   * @returns {string} Formatted date (e.g., "Oct 12, 2026")
   */
  formatDate: (dateString) => {
    if (!dateString) return "N/A";
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  },

  /**
   * Debounce a function call.
   * @param {Function} func - Function to debounce
   * @param {number} wait - Delay in ms
   */
  debounce: (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * Display a global toast notification.
   * @param {string} message - The message to display
   * @param {string} type - 'success', 'error', 'warning', 'info'
   */
  showToast: (message, type = 'info') => {
    // Assuming a toast container exists in the DOM via component injection
    const container = document.getElementById('toast-container');
    if (!container) {
      console.warn('Toast container not found. Fallback alert:', message);
      return;
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type} fade-in`;
    toast.innerHTML = `
      <div class="toast-content">
        <span>${message}</span>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
};
