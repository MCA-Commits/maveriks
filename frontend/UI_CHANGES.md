# UI redesign v3 – what changed

Applies to both `src/` (main app) and `mvc/` (MVC variant). No API, routing or business logic was changed.

## Look
- New identity: **pine green** for actions and **flame orange** reserved for streaks, so the streak is the one hot colour on every screen.
- Fonts: Bricolage Grotesque (headings), Figtree (text), JetBrains Mono (code). Loaded from Google Fonts in `index.html`.
- Flat, bordered surfaces instead of gradients and glows. Light and dark themes both redone.
- Every post and explore tile has a **coloured left edge by difficulty** (green / amber / red).
- Avatars get a colour per person.

## Easier to use
- **Streak pill in the top bar**: current days at a glance, click to open streak details.
- **Home hero** shows this week's posting days and a plain sentence on streak status ("Post today to keep your 4-day streak going").
- **Long posts start collapsed** with Read more; **long code collapses** with "Show all N lines" and still has Copy.
- **Password show/hide** on sign-in.
- **Mobile**: bottom bar with a raised Create button in the middle; author line no longer squeezes.
- Empty state on Home has a "Write the first one" button.
- Sign-in page: dark brand panel with a live-looking streak week; shorter, friendlier copy.

## Files touched
`src/styles.css` (copied to `src/components/style.css` and `mvc/src/views/styles/styles.css`), `index.html` (both),
`components/ui.jsx` (both), Sidebar, PostCard, Home, Explore, Login, top bar (`App.jsx` / `TopBar.jsx`).
