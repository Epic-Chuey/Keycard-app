# 2026-09-29 - Sidebar: Issue and Access moved above Cubework Email Request

Per Huy's request. In `public/index.html`'s `#appSwitcher`, the `Issue` and `Access` buttons (previously the last two items, below the Cubework Email Request sub-nav) now sit directly above the Cubework Email Request button. Sidebar order: Standup, Daily To-Do, Roadmap, Network Map Tool (grant-gated), **Issue, Access (owner-only)**, Cubework Email Request + its sub-nav.

- Markup move only: same elements, `data-app` values, `id="accessTabBtn"`, icons and classes. `isOwner()` gating of `accessTabBtn` and the appSwitcher click handler in `src/app.js` are untouched; no JS depends on DOM order (only `.tab:not(.tab-sub)` class queries). No `npm run build` needed - `src/app.js` unchanged.
- "Accesses" is not a separate nav item; it is only a section label inside the Access page (`src/app.js`, Manage Access user list), so there is exactly one Access entry.
- Verified on the static preview: order correct, one Issue / one Access, Issue and Cubework Email Request clicks activate the right tab. Access is hidden when signed out (owner-only, unchanged).
