# Nashik One - Mandatory Development Rules

These rules represent the strict architectural boundaries for the project. **Any deviation is considered a critical failure.**

## Frontend Constraints
1. **Never use React, Vue, Angular, or Svelte.**
2. **Never use TypeScript, JSX, or TSX.**
3. **Never use Tailwind CSS.**
4. **HTML5, CSS3, and Vanilla JavaScript (ES6) ONLY.**
5. **Bootstrap 5 is strictly limited to grid and responsive utilities.** Do not use Bootstrap components (modals, buttons, navbars).

## UI/UX Rules
6. **Always use semantic HTML** (`<nav>`, `<main>`, `<article>`, `<aside>`).
7. **Never use inline CSS.** All styling must be in the respective modular CSS files.
8. **Never use inline JavaScript.** (No `onclick=` attributes in HTML; attach event listeners in JS files).
9. **Never duplicate components.** Use the JS component injector to load reusable fragments (Navbar, Sidebar).
10. **Always maintain responsive layouts.** The app must work flawlessly on mobile, tablet, and desktop.
11. **Always maintain accessibility.** Use proper aria labels, alt text, and color contrast.

## API & Data Rules
12. **Use `fetch()` only through `api.js`.** Never call `fetch` directly inside page scripts. The `ApiClient` manages tokens and headers.
13. **Every page must have its own dedicated JS file.** (e.g., `dashboard.html` maps to `dashboard.js`).
14. **Never hardcode URLs or API keys in the frontend.** 

## Backend Constraints
15. **Node.js and Express.js ONLY.** (No Next.js or NestJS).
16. **Database access only via Drizzle ORM.**
17. **Strict layered architecture**: Routes -> Controllers -> Services -> Repositories.
18. **Never call Gemini AI or Supabase directly from the browser.** All secure operations must route through the Express backend.

## Workflow & Documentation Rules
19. **Always update documentation.** The `docs/` folder is the single source of truth.
20. **Always read `memory.md` before starting a task.**
21. **Always append to `memory.md` and `changelog.md` after EVERY completed task.**
22. **Never overwrite previous history in `memory.md`.**
23. **Always document new modules.**
24. **Follow SOLID principles** where applicable in the backend.
25. **Never delete files without a clear, documented reason.**
26. **Never break previous functionality.** Test changes thoroughly.

## Phase Execution Rules (Meta-Rules)
27. **Read all documentation** before beginning any phase.
28. **Implement only one phase** at a time per task.
29. **Test** the phase thoroughly after implementation.
30. **Update `memory.md`, `phases.md`, and `changelog.md`** accurately after testing.
31. **Never implement more than one phase** in a single task.
32. **Never redesign previous work** without explicit user approval.
33. **Maintain backward compatibility** with previous phases.
34. **Commit to git** after every completed phase.

## Git Workflow Rules
35. **Never commit directly to main.** All work must be done on personal branches (`kunallp`, `khushi`, `vaishnavi`).
36. **Test before pushing.** All code must be tested locally before pushing to the remote branch.
37. **Update documentation after each completed task.** Keeping `docs/` accurate is mandatory.
38. **Create pull requests or merge only after review.** Code must be reviewed before entering `main`.
39. **No cross-team file modifications.** No one should modify another team member's files without prior discussion.
