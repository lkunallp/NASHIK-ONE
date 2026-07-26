# Nashik One - Design System

## UI Principles
- **Modern Government**: The portal must feel official, trustworthy, yet highly modern and accessible.
- **Aesthetic Excellence**: Avoid generic designs. Use vibrant, curated color palettes, glassmorphism, and micro-animations to create a premium feel.
- **Clarity Over Clutter**: Ensure high contrast, readable typography, and ample whitespace.

## Colours
- **Primary**: `#2563EB` (Trust Blue)
- **Primary Dark**: `#1D4ED8`
- **Primary Light**: `#EFF6FF`
- **Secondary**: `#475569`
- **Background (Light)**: `#F8FAFC`
- **Surface (Light)**: `#FFFFFF`
- **Background (Dark)**: `#0F172A`
- **Surface (Dark)**: `#1E293B`
- **Text Main**: `#0F172A` (Light mode) / `#F8FAFC` (Dark mode)
- **Text Muted**: `#64748B` (Light mode) / `#94A3B8` (Dark mode)
- **Success**: `#10B981` (Emerald)
- **Warning**: `#F59E0B` (Amber)
- **Danger**: `#EF4444` (Rose)

## Typography
- **Font Family**: `Poppins`, sans-serif.
- **Base Size**: 16px.
- **Headings**: Bold (600-700 weight).
- **H1**: 2.5rem
- **H2**: 2rem
- **H3**: 1.75rem
- **H4**: 1.5rem
- **H5**: 1.25rem
- **H6**: 1rem
- **Body text**: 1rem (400 weight).
- **Small text**: 0.875rem.

## Spacing
- Base unit: 4px (`0.25rem`).
- Common spacing utilities: 4px, 8px, 16px, 24px, 32px, 48px, 64px.

## Grid & Breakpoints (Bootstrap 5 Subset)
- **sm**: 576px
- **md**: 768px
- **lg**: 992px
- **xl**: 1200px
- We rely on the 12-column grid system exclusively for structural layouts.

## Border Radius
- **sm**: `4px`
- **md**: `8px` (Standard for inputs/buttons)
- **lg**: `12px` (Standard for cards)
- **full**: `9999px` (Badges, Avatars)

## Shadow System
- **sm**: `0 1px 2px 0 rgba(0, 0, 0, 0.05)`
- **md**: `0 4px 6px -1px rgba(0, 0, 0, 0.1)` (Cards)
- **lg**: `0 10px 15px -3px rgba(0, 0, 0, 0.1)` (Modals, Dropdowns)
- *Shadows are subtly adjusted with a lighter opacity in Dark Mode.*

## Glassmorphism Rules
- Used sparingly for premium effect (e.g., sticky headers, overlay backgrounds).
- Background: `rgba(255, 255, 255, 0.7)` (Light) / `rgba(30, 41, 59, 0.7)` (Dark)
- Backdrop Filter: `blur(10px)`
- Border: 1px solid `rgba(255, 255, 255, 0.2)`

## Buttons
- **Primary**: Solid background, high contrast text. Subtle hover lift (`transform: translateY(-2px)`).
- **Outline**: Transparent background, 1px border. Background fills on hover.
- **Padding**: `0.75rem 1.5rem` (Standard).
- **Transitions**: `all 0.2s ease`.

## Cards
- Padded containers (`1.5rem`).
- Border Radius `lg`.
- Shadow `md`.
- Border `1px solid var(--border)`.

## Forms
- Labels: Bold, small, muted.
- Inputs: `1px` border, lightly rounded, distinct focus ring (`box-shadow: 0 0 0 3px var(--primary-light)`).
- Background: Matches the surface but slightly recessed.

## Tables
- Clean, minimal borders.
- Header row is slightly tinted.
- Cell padding: `1rem`.

## Components
- **Navbar**: 70px height, sticky top, glassmorphic if needed, contains Theme toggle and Profile.
- **Sidebar**: 260px width, fixed left. Collapses off-screen on mobile (`< 991px`).
- **Dashboard Widgets**: Clean KPI boxes with large numbers and subtle background tints for specific metrics (Success/Warning).
- **Icons**: FontAwesome 6 (solid).

## Animations
- **Fade In**: Standard for page loads (`opacity 0 -> 1` over 0.4s).
- **Slide Up**: For modals and cards entering the viewport.
- **Hover Lift**: Micro-interaction for buttons and cards.

## Dark / Light Mode
- Controlled via `data-theme="dark"` attribute on the `<body>`.
- Uses native CSS variables (`var(--bg)`, `var(--text)`) defined in `variables.css`.
- Persists user choice in `localStorage`.

## Accessibility
- Minimum contrast ratio of 4.5:1 for standard text.
- Form inputs must have explicit `<label>`.
- Use ARIA attributes where semantic HTML is insufficient.

## Responsive Guidelines
- Mobile-first approach.
- Tables must be wrapped in `.table-responsive` (`overflow-x: auto`).
- Sidebars transition to hamburger menus on mobile.
