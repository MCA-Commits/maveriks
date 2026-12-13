import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App, { AppErrorBoundary, applyTheme, resolveTheme } from "./App";
import "./views/styles/styles.css";

/* ------------------------------------------------------------------ */
/* Shell styles. Injected here so this file and App.jsx are all that   */
/* is needed. Every class is prefixed "sx-" to avoid clashing with     */
/* styles.css. Change the --sx-* variables to match your palette.      */
/* ------------------------------------------------------------------ */
const SHELL_CSS = `
:root {
  --sx-bg: #ffffff; --sx-surface: #ffffff; --sx-sunken: #f3f4f6;
  --sx-text: #14171f; --sx-muted: #5b6372; --sx-line: #dfe2e8;
  --sx-accent: #2f5bea; --sx-accent-text: #ffffff;
  --sx-success: #14804a; --sx-danger: #c2312d;
  --sx-warn-bg: #fff4d6; --sx-warn-text: #6b4a00;
  --sx-shadow: 0 12px 40px rgba(16, 24, 40, 0.18);
  --sx-radius: 10px; --sx-tabs-h: 60px;
}
:root[data-theme="dark"] {
  --sx-bg: #0f1218; --sx-surface: #171b23; --sx-sunken: #1e232d;
  --sx-text: #e8ebf1; --sx-muted: #9aa3b2; --sx-line: #2a303c;
  --sx-accent: #7c9bff; --sx-accent-text: #0b1020;
  --sx-success: #4cc38a; --sx-danger: #ff7b76;
  --sx-warn-bg: #3a2f10; --sx-warn-text: #ffd978;
  --sx-shadow: 0 12px 40px rgba(0, 0, 0, 0.55);
}

.sx-btn:focus-visible, .sx-icon-btn:focus-visible, .sx-dock-btn:focus-visible,
.sx-tab:focus-visible, .sx-skip:focus-visible, .sx-toast-action:focus-visible {
  outline: 2px solid var(--sx-accent); outline-offset: 2px;
}

.sx-skip {
  position: fixed; left: 12px; top: -48px; z-index: 1000; padding: 8px 14px;
  border-radius: var(--sx-radius); background: var(--sx-accent); color: var(--sx-accent-text);
  text-decoration: none; font-weight: 600; transition: top 0.15s;
}
.sx-skip:focus { top: 12px; }

.sx-boot { display: flex; align-items: center; justify-content: center; gap: 12px;
  min-height: 100vh; color: var(--sx-muted); background: var(--sx-bg); }
.sx-spinner { width: 18px; height: 18px; border: 2px solid var(--sx-line);
  border-top-color: var(--sx-accent); border-radius: 50%; animation: sx-spin 0.8s linear infinite; }
@keyframes sx-spin { to { transform: rotate(360deg); } }

.sx-view { animation: sx-fade 0.18s ease-out; }
@keyframes sx-fade { from { opacity: 0; } to { opacity: 1; } }

.sx-offline { position: fixed; top: 0; left: 0; right: 0; z-index: 900; display: flex;
  align-items: center; justify-content: center; gap: 8px; padding: 8px 16px; font-size: 0.875rem;
  background: var(--sx-warn-bg); color: var(--sx-warn-text); border-bottom: 1px solid var(--sx-line); }

.sx-sidebar-slot { display: contents; }
.sx-scrim { display: none; }

.sx-btn { font: inherit; padding: 8px 14px; border-radius: var(--sx-radius);
  border: 1px solid var(--sx-line); background: var(--sx-surface); color: var(--sx-text); cursor: pointer; }
.sx-btn:hover { background: var(--sx-sunken); }
.sx-btn.is-primary { background: var(--sx-accent); border-color: var(--sx-accent);
  color: var(--sx-accent-text); font-weight: 600; }
.sx-btn.is-primary:hover { filter: brightness(1.08); }
.sx-icon-btn { display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0;
  border: 0; border-radius: 8px; background: transparent; color: var(--sx-muted); cursor: pointer; }
.sx-icon-btn:hover { background: var(--sx-sunken); color: var(--sx-text); }

kbd { display: inline-block; min-width: 20px; padding: 1px 6px; border: 1px solid var(--sx-line);
  border-bottom-width: 2px; border-radius: 6px; background: var(--sx-sunken); color: var(--sx-muted);
  font: 600 0.75rem/1.5 inherit; text-align: center; }

.sx-dock { position: fixed; right: 20px; bottom: 20px; z-index: 40; display: flex; align-items: center;
  gap: 6px; padding: 6px; border: 1px solid var(--sx-line); border-radius: 999px;
  background: var(--sx-surface); box-shadow: var(--sx-shadow); }
.sx-dock-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: 36px; min-width: 36px; padding: 0 9px; border: 0; border-radius: 999px;
  background: transparent; color: var(--sx-text); font: inherit; font-size: 0.875rem; cursor: pointer; }
.sx-dock-btn:hover { background: var(--sx-sunken); }
.sx-dock-btn.is-wide { padding: 0 14px 0 11px; }

.sx-overlay { position: fixed; inset: 0; z-index: 800; display: flex; align-items: flex-start;
  justify-content: center; padding: 12vh 16px 16px; background: rgba(8, 11, 18, 0.5); }
.sx-dialog, .sx-palette { width: min(560px, 100%); max-height: 76vh; display: flex; flex-direction: column;
  border: 1px solid var(--sx-line); border-radius: 14px; background: var(--sx-surface);
  color: var(--sx-text); box-shadow: var(--sx-shadow); overflow: hidden; animation: sx-pop 0.14s ease-out; }
@keyframes sx-pop { from { opacity: 0; transform: translateY(-6px) scale(0.985); } to { opacity: 1; transform: none; } }
.sx-dialog-head { display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; border-bottom: 1px solid var(--sx-line); }
.sx-dialog-head h2 { margin: 0; font-size: 1rem; }

.sx-palette-search { display: flex; align-items: center; gap: 10px; padding: 12px 16px;
  border-bottom: 1px solid var(--sx-line); color: var(--sx-muted); }
.sx-palette-search input { flex: 1; border: 0; outline: 0; background: transparent;
  color: var(--sx-text); font: inherit; font-size: 1rem; }
.sx-palette-list { margin: 0; padding: 6px; list-style: none; overflow-y: auto; }
.sx-palette-group { padding: 10px 10px 4px; font-size: 0.75rem; font-weight: 600; color: var(--sx-muted); }
.sx-palette-item { display: flex; align-items: center; gap: 12px; padding: 9px 10px;
  border-radius: 8px; cursor: pointer; }
.sx-palette-item.is-active { background: var(--sx-sunken); }
.sx-palette-label { flex: 1; }
.sx-palette-empty { padding: 28px 16px; text-align: center; color: var(--sx-muted); }
.sx-palette-foot { display: flex; gap: 16px; padding: 8px 16px; border-top: 1px solid var(--sx-line);
  font-size: 0.75rem; color: var(--sx-muted); }

.sx-keys { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 24px; padding: 16px; overflow-y: auto; }
.sx-keys h3 { margin: 0 0 8px; font-size: 0.8125rem; color: var(--sx-muted); }
.sx-keys dl { margin: 0; }
.sx-keys-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 0; }
.sx-keys-row dt { margin: 0; }
.sx-keys-row dd { margin: 0; display: flex; gap: 4px; align-items: center; }
.sx-keys-row em { margin: 0 4px; font-size: 0.75rem; font-style: normal; color: var(--sx-muted); }

.sx-toasts { position: fixed; left: 50%; bottom: 24px; z-index: 1100; display: flex;
  flex-direction: column; gap: 8px; width: min(420px, calc(100vw - 24px));
  transform: translateX(-50%); pointer-events: none; }
.sx-toast { pointer-events: auto; display: flex; align-items: center; gap: 10px;
  padding: 10px 10px 10px 14px; border: 1px solid var(--sx-line); border-left-width: 4px;
  border-radius: var(--sx-radius); background: var(--sx-surface); color: var(--sx-text);
  box-shadow: var(--sx-shadow); animation: sx-pop 0.16s ease-out; }
.sx-toast.is-success { border-left-color: var(--sx-success); }
.sx-toast.is-success > svg:first-child { color: var(--sx-success); }
.sx-toast.is-error { border-left-color: var(--sx-danger); }
.sx-toast.is-error > svg:first-child { color: var(--sx-danger); }
.sx-toast.is-info { border-left-color: var(--sx-accent); }
.sx-toast.is-info > svg:first-child { color: var(--sx-accent); }
.sx-toast-msg { flex: 1; font-size: 0.9375rem; }
.sx-toast-action { border: 0; background: transparent; color: var(--sx-accent);
  font: inherit; font-weight: 600; cursor: pointer; }

.sx-fallback { max-width: 520px; margin: 12vh auto; padding: 24px; border: 1px solid var(--sx-line);
  border-radius: 14px; background: var(--sx-surface); color: var(--sx-text); }
.sx-fallback.is-full { margin-top: 20vh; }
.sx-fallback h2 { margin: 0 0 8px; }
.sx-fallback p { margin: 0 0 12px; color: var(--sx-muted); }
.sx-fallback-detail { margin: 0 0 16px; padding: 10px 12px; border-radius: 8px;
  background: var(--sx-sunken); font-size: 0.8125rem; white-space: pre-wrap; overflow-wrap: anywhere; }
.sx-fallback-actions { display: flex; gap: 8px; }

.sx-tabs { display: none; }

@media (max-width: 860px) {
  .sx-dock { display: none; }
  .sx-tabs { position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; display: grid;
    grid-template-columns: repeat(5, 1fr);
    height: calc(var(--sx-tabs-h) + env(safe-area-inset-bottom, 0px));
    padding-bottom: env(safe-area-inset-bottom, 0px);
    border-top: 1px solid var(--sx-line); background: var(--sx-surface); }
  .sx-tab { display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 3px; border: 0; background: transparent; color: var(--sx-muted);
    font: inherit; font-size: 0.6875rem; cursor: pointer; }
  .sx-tab.is-active { color: var(--sx-accent); font-weight: 600; }

  .sx-sidebar-slot { display: block; position: fixed; top: 0; bottom: 0; left: 0; z-index: 120;
    width: min(300px, 84vw); overflow-y: auto; background: var(--sx-surface);
    border-right: 1px solid var(--sx-line); box-shadow: var(--sx-shadow);
    transform: translateX(-102%); transition: transform 0.2s ease-out; }
  .sx-drawer-open .sx-sidebar-slot { transform: none; }
  .sx-scrim { display: block; position: fixed; inset: 0; z-index: 110; border: 0; background: rgba(8, 11, 18, 0.5); }

  .content { padding-bottom: calc(var(--sx-tabs-h) + 16px + env(safe-area-inset-bottom, 0px)); }
  .sx-toasts { bottom: calc(var(--sx-tabs-h) + 16px + env(safe-area-inset-bottom, 0px)); }
  .sx-overlay { padding-top: 6vh; }
}

@media (prefers-reduced-motion: reduce) {
  .sx-view, .sx-spinner, .sx-palette, .sx-dialog, .sx-toast { animation: none !important; }
  .sx-sidebar-slot { transition: none; }
}
`;

const style = document.createElement("style");
style.id = "sx-shell-styles";
style.textContent = SHELL_CSS;
document.head.appendChild(style);

// Set the theme before the first paint so dark-mode users never see a light flash.
applyTheme(resolveTheme());

const container = document.getElementById("root");
if (!container) throw new Error('Missing <div id="root"></div> in index.html');

createRoot(container).render(
  <StrictMode>
    <AppErrorBoundary scope="app">
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
