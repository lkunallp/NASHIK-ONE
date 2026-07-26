/**
 * Nashik One - Theme Manager
 * Handles Dark/Light mode toggling and persistence.
 */

class ThemeManager {
  constructor() {
    this.themeKey = 'nashik_theme';
    this.currentTheme = localStorage.getItem(this.themeKey) || 'light';
    this.init();
  }

  init() {
    this.applyTheme(this.currentTheme);
    this.setupListeners();
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.currentTheme = theme;
    localStorage.setItem(this.themeKey, theme);
    
    // Update toggle button icon if it exists
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.innerHTML = theme === 'dark' 
        ? '<i class="fa-solid fa-sun"></i>' 
        : '<i class="fa-solid fa-moon"></i>';
    }
  }

  toggleTheme() {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.applyTheme(newTheme);
  }

  setupListeners() {
    // We delegate the listener to the document in case the button is injected later
    document.addEventListener('click', (e) => {
      if (e.target.closest('#theme-toggle')) {
        this.toggleTheme();
      }
    });
  }
}

// Initialize immediately so it applies before body renders completely
window.themeManager = new ThemeManager();
