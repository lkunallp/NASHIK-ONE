# Nashik One - Frontend

This is the pure HTML/CSS/Vanilla JS frontend for the Nashik One platform.
It strictly adheres to a completely decoupled architecture, communicating with the Express.js backend entirely via REST APIs.

## Technology Stack
- **HTML5**: Semantic tags for maximum accessibility.
- **CSS3**: Modular design system (no Tailwind). Custom variables, grids, and glassmorphism.
- **Vanilla JavaScript (ES6)**: No frameworks (React, Vue, Angular are strictly prohibited).
- **Bootstrap 5**: Only the grid system (`bootstrap-grid.min.css`) is allowed for layout.
- **Chart.js**: For admin/department analytics.
- **Font Awesome**: Icons.

## Architecture

### CSS Modular System (`assets/css/`)
- `variables.css`: Core design tokens (colors, spacing, typography).
- `reset.css`: Cross-browser normalization.
- `typography.css`: Font families and heading scales.
- `layout.css`: Structural wrappers (navbar, sidebar, main content area).
- `components.css`: Specific UI elements (cards, forms, buttons).
- `utilities.css`: Helper classes (margin, padding, text-align).
- `animations.css`: Keyframes for fades, slides, and micro-interactions.
- `responsive.css`: Media queries for mobile/tablet optimization.

### JavaScript (`assets/js/`)
- `api.js`: The centralized HTTP client. Manages JWT injection, token refresh, and all network calls.
- `app.js`: The global initializer. Loads HTML components dynamically and manages global UI state.
- `theme.js`: Manages Light/Dark mode toggling and local storage persistence.
- `utils.js`: Reusable helper functions (date formatting, debouncing).

### Component Injection
To avoid duplicating HTML (since we have no framework), reusable UI parts like navbars and sidebars are stored in `components/` as `.html` files. The `app.js` script fetches and injects them into the DOM automatically via `data-component` attributes.

## Development Rules
1. **Never use inline CSS or JS**.
2. **Every page must have its own dedicated JS file**.
3. **Always use the `window.api` wrapper for network requests.**
4. **Follow the `docs/` guidelines.**
