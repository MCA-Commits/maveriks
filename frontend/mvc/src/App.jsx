// Root: wires the App controller to the views and hosts the app-wide shell
// (navigation drawer, command palette, shortcuts, theme, toasts, offline banner).
import { Component, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAppController } from "./controllers/useAppController";
import Sidebar from "./views/components/Sidebar";
import TopBar from "./views/components/TopBar";
import PostModal from "./views/components/PostModal";
import FeedbackDialog from "./views/components/FeedbackDialog";
import LoginPage from "./views/pages/LoginPage";
import HomePage from "./views/pages/HomePage";
import ExplorePage from "./views/pages/ExplorePage";
import CreatePage from "./views/pages/CreatePage";
import StreakPage from "./views/pages/StreakPage";
import AdminPage from "./views/pages/AdminPage";

const APP_NAME = "Community";

const PAGE_TITLES = {
  home: "Home",
  discussions: "Discussions",
  bookmarks: "Bookmarks",
  explore: "Explore",
  create: "New post",
  streak: "Streak",
  admin: "Admin",
};

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */
const ICON_PATHS = {
  home: "M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10",
  explore: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5 5-2Z",
  plus: "M12 5v14M5 12h14",
  streak: "M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.2 1 2 2 2 0-3-1-5 1-8Z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 3-4.3-4.3",
  up: "M12 19V5M6 11l6-6 6 6",
  offline: "M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18",
  close: "M6 6l12 12M18 6 6 18",
  keyboard: "M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10",
  command: "M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V9Z",
  chat: "M4 5h16v11H9l-5 4V5Z",
  bookmark: "M6 4h12v17l-6-4-6 4V4Z",
  shield: "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3Z",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  feedback: "M4 5h16v11H9l-5 4V5ZM8 9h8M8 12h5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 8h.01",
  alert: "M12 3 2 20h20L12 3ZM12 10v4M12 17h.01",
};

function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={ICON_PATHS[name] || ICON_PATHS.info} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Theme (also used by main.jsx to avoid a flash before first paint)   */
/* ------------------------------------------------------------------ */
const THEME_KEY = "app-theme"; // "light" | "dark" | "system"
const DARK_QUERY = "(prefers-color-scheme: dark)";

const readTheme = () => {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
};

export function resolveTheme(pref = readTheme() || "system") {
  if (pref === "light" || pref === "dark") return pref;
  return window.matchMedia?.(DARK_QUERY).matches ? "dark" : "light";
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

function useTheme() {
  const [pref, setPref] = useState(() => readTheme() || "system");
  const [resolved, setResolved] = useState(() => resolveTheme(pref));

  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY);
    const update = () => setResolved(resolveTheme(pref));
    update();
    mq?.addEventListener?.("change", update);
    return () => mq?.removeEventListener?.("change", update);
  }, [pref]);

  useEffect(() => applyTheme(resolved), [resolved]);

  const toggle = useCallback(() => {
    const next = resolved === "dark" ? "light" : "dark";
    setPref(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* lasts for this session only */ }
  }, [resolved]);

  return { pref, resolved, toggle };
}

/* ------------------------------------------------------------------ */
/* Small hooks                                                         */
/* ------------------------------------------------------------------ */
function useOnlineStatus() {
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

const isTyping = (el) =>
  !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

// Keys: "mod+k" (works while typing), "/" or "?" (single keys), "g h" (press g, then h).
function useHotkeys(bindings, enabled = true) {
  const ref = useRef(bindings);
  ref.current = bindings;

  useEffect(() => {
    if (!enabled) return undefined;
    let pending = null;
    let timer = null;
    const clear = () => { pending = null; clearTimeout(timer); };

    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const map = ref.current;

      if (mod && key === "k") {
        e.preventDefault();
        map["mod+k"]?.();
        return;
      }
      if (isTyping(e.target) || mod || e.altKey) return;

      if (pending === "g") {
        const fn = map[`g ${key}`];
        clear();
        if (fn) { e.preventDefault(); fn(); }
        return;
      }
      if (key === "g") {
        pending = "g";
        timer = setTimeout(clear, 900);
        return;
      }
      const fn = map[e.key];
      if (fn) { e.preventDefault(); fn(); }
    };

    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(timer); };
  }, [enabled]);
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */
const ToastContext = createContext(null);
const TOAST_ICONS = { success: "check", error: "alert", info: "info" };

function ToastProvider({ children, max = 4 }) {
  const [items, setItems] = useState([]);
  const nextId = useRef(1);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, { tone = "info", duration = 4000, action } = {}) => {
    const id = nextId.current++;
    setItems((list) => [...list.slice(-(max - 1)), { id, message, tone, action }]);
    if (duration > 0) timers.current.set(id, setTimeout(() => dismiss(id), duration));
    return id;
  }, [dismiss, max]);

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach(clearTimeout);
  }, []);

  const api = useMemo(() => ({
    push,
    dismiss,
    info: (m, o) => push(m, { ...o, tone: "info" }),
    success: (m, o) => push(m, { ...o, tone: "success" }),
    error: (m, o) => push(m, { duration: 7000, ...o, tone: "error" }),
  }), [push, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="sx-toasts" role="region" aria-label="Notifications" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`sx-toast is-${t.tone}`}>
            <Icon name={TOAST_ICONS[t.tone] || "info"} />
            <span className="sx-toast-msg">{t.message}</span>
            {t.action && (
              <button type="button" className="sx-toast-action" onClick={() => { t.action.run(); dismiss(t.id); }}>
                {t.action.label}
              </button>
            )}
            <button type="button" className="sx-icon-btn" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

// Reports errors that happen outside React rendering (failed requests, timers).
function GlobalErrorWatcher() {
  const toast = useToast();
  useEffect(() => {
    const onRejection = (e) => {
      console.error("[unhandledrejection]", e.reason);
      toast.error("Something went wrong. Check your connection and try again.");
    };
    window.addEventListener("unhandledrejection", onRejection);
    return () => window.removeEventListener("unhandledrejection", onRejection);
  }, [toast]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Error boundary                                                      */
/* ------------------------------------------------------------------ */
// scope="app" gives the full-screen fallback; the default keeps the shell usable
// when one page crashes. A new resetKey (for example, another page) clears the error.
export class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const full = this.props.scope === "app";
    return (
      <div className={`sx-fallback${full ? " is-full" : ""}`} role="alert">
        <h2>{full ? "The app hit a problem" : "This page couldn't load"}</h2>
        <p>
          {full
            ? "Reload to start fresh. Anything already saved to the server is safe."
            : "The rest of the app still works. Try again, or open another page from the sidebar."}
        </p>
        <pre className="sx-fallback-detail">{String(error?.message || error)}</pre>
        <div className="sx-fallback-actions">
          {!full && <button type="button" className="sx-btn" onClick={() => this.setState({ error: null })}>Try again</button>}
          <button type="button" className="sx-btn is-primary" onClick={() => window.location.reload()}>Reload app</button>
        </div>
      </div>
    );
  }
}

/* ------------------------------------------------------------------ */
/* Command palette                                                     */
/* ------------------------------------------------------------------ */
function CommandPalette({ open, actions, onClose }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return actions;
    return actions.filter((a) => {
      const hay = `${a.label} ${a.group} ${a.keywords || ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [actions, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const choose = (a) => { if (a) { onClose(); a.run(); } };

  const onKeyDown = (e) => {
    if (e.key === "Escape") { e.preventDefault(); onClose(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (results.length ? (i + 1) % results.length : 0)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(results[active]); }
  };

  let lastGroup = null;
  return (
    <div className="sx-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sx-palette" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKeyDown}>
        <div className="sx-palette-search">
          <Icon name="search" />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages and actions" aria-label="Search pages and actions"
            role="combobox" aria-expanded="true" aria-controls="sx-palette-list"
            aria-activedescendant={results[active] ? `sx-cmd-${results[active].id}` : undefined} />
          <kbd>Esc</kbd>
        </div>
        <ul id="sx-palette-list" className="sx-palette-list" role="listbox" ref={listRef}>
          {results.length === 0 && (
            <li className="sx-palette-empty">Nothing matches “{query}”. Try a page name like explore or streak.</li>
          )}
          {results.map((a, i) => {
            const header = a.group !== lastGroup ? a.group : null;
            lastGroup = a.group;
            return (
              <li key={a.id} role="presentation">
                {header && <div className="sx-palette-group">{header}</div>}
                <div id={`sx-cmd-${a.id}`} data-index={i} role="option" aria-selected={i === active}
                  className={`sx-palette-item${i === active ? " is-active" : ""}`}
                  onMouseMove={() => setActive(i)} onClick={() => choose(a)}>
                  <Icon name={a.icon || "command"} />
                  <span className="sx-palette-label">{a.label}</span>
                  {a.hint && <kbd>{a.hint}</kbd>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="sx-palette-foot">
          <span><kbd>↑</kbd> <kbd>↓</kbd> to move</span>
          <span><kbd>Enter</kbd> to open</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shortcuts dialog                                                    */
/* ------------------------------------------------------------------ */
const SHORTCUT_GROUPS = [
  { title: "Go to", sequence: true, items: [
    ["Home", ["g", "h"]], ["Explore", ["g", "e"]], ["Discussions", ["g", "d"]],
    ["Bookmarks", ["g", "b"]], ["Streak", ["g", "s"]],
  ] },
  { title: "Anywhere", items: [
    ["New post", ["c"]], ["Focus search", ["/"]], ["Open command palette", ["Ctrl", "K"]],
    ["Show this list", ["?"]], ["Close dialog", ["Esc"]],
  ] },
];

function ShortcutsDialog({ open, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="sx-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sx-dialog" role="dialog" aria-modal="true" aria-labelledby="sx-keys-title">
        <header className="sx-dialog-head">
          <h2 id="sx-keys-title">Keyboard shortcuts</h2>
          <button ref={closeRef} type="button" className="sx-icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="sx-keys">
          {SHORTCUT_GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <dl>
                {g.items.map(([label, keys]) => (
                  <div key={label} className="sx-keys-row">
                    <dt>{label}</dt>
                    <dd>
                      {keys.map((k, i) => (
                        <span key={k}>{i > 0 && g.sequence && <em>then</em>}<kbd>{k}</kbd></span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile tab bar                                                      */
/* ------------------------------------------------------------------ */
const TABS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "explore", label: "Explore", icon: "explore" },
  { id: "create", label: "Post", icon: "plus" },
  { id: "streak", label: "Streak", icon: "streak" },
];

function MobileTabs({ view, onGo, onMore, menuOpen }) {
  return (
    <nav className="sx-tabs" aria-label="Primary">
      {TABS.map((t) => (
        <button key={t.id} type="button" className={`sx-tab${view === t.id ? " is-active" : ""}`}
          aria-current={view === t.id ? "page" : undefined} onClick={() => onGo(t.id)}>
          <Icon name={t.icon} size={20} />
          <span>{t.label}</span>
        </button>
      ))}
      <button type="button" className={`sx-tab${menuOpen ? " is-active" : ""}`} aria-expanded={menuOpen} onClick={onMore}>
        <Icon name="more" size={20} />
        <span>More</span>
      </button>
    </nav>
  );
}

function BootScreen() {
  return (
    <div className="boot sx-boot" role="status" aria-live="polite">
      <span className="sx-spinner" aria-hidden="true" />
      <span>Loading your workspace…</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */
function AppShell() {
  const app = useAppController();
  const { me, stats, view, go } = app;

  const toast = useToast();
  const theme = useTheme();
  const online = useOnlineStatus();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const contentRef = useRef(null);
  const wasOnline = useRef(true);

  const signedIn = !!me;
  const isAdmin = !!me?.is_admin;

  // Navigation that also tidies the shell: closes drawer and palette, resets scroll.
  const navigate = useCallback((next, opts) => {
    go(next, opts);
    setDrawerOpen(false);
    setPaletteOpen(false);
    contentRef.current?.scrollTo?.({ top: 0 });
  }, [go]);

  const focusSearch = useCallback(() => {
    setDrawerOpen(false);
    app.searchRef?.current?.focus();
  }, [app.searchRef]);

  const handleLogout = useCallback(async () => {
    try {
      await app.logout();
      toast.info("You're signed out.");
    } catch {
      toast.error("Couldn't sign out. Try again.");
    }
  }, [app, toast]);

  // Controller callbacks are passed through unchanged, with a confirmation toast added.
  const handlePostCreated = useCallback((...args) => {
    app.onPostCreated?.(...args);
    toast.success("Post published.");
  }, [app, toast]);

  const handleModalPostDeleted = useCallback((...args) => {
    app.onModalPostDeleted?.(...args);
    toast.info("Post deleted.");
  }, [app, toast]);

  // Browser tab title follows the page.
  useEffect(() => {
    document.title = signedIn ? `${PAGE_TITLES[view] || APP_NAME} · ${APP_NAME}` : `Sign in · ${APP_NAME}`;
  }, [view, signedIn]);

  // URL hash and active page stay in sync so refresh, back and shared links work.
  useEffect(() => {
    if (!signedIn || !view) return;
    const want = `#${view}`;
    if (window.location.hash !== want) window.history.replaceState(null, "", want);
  }, [view, signedIn]);

  useEffect(() => {
    if (!signedIn) return undefined;
    const onHash = () => {
      const next = window.location.hash.replace("#", "");
      if (next && next !== view && PAGE_TITLES[next] && (next !== "admin" || isAdmin)) go(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [signedIn, view, isAdmin, go]);

  // Connection changes.
  useEffect(() => {
    if (online && !wasOnline.current) toast.success("Back online.");
    wasOnline.current = online;
  }, [online, toast]);

  // Drawer closes on Escape.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Back-to-top button appears after about a screen of scrolling.
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return undefined;
    const onScroll = () => setScrolled(el.scrollTop > 480);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [signedIn]);

  useHotkeys({
    "mod+k": () => setPaletteOpen((o) => !o),
    "/": focusSearch,
    "?": () => setHelpOpen(true),
    c: () => navigate("create", { kind: "solution" }),
    "g h": () => navigate("home"),
    "g e": () => navigate("explore"),
    "g d": () => navigate("discussions"),
    "g b": () => navigate("bookmarks"),
    "g s": () => navigate("streak"),
  }, signedIn && !app.modal && !app.feedbackOpen);

  const actions = useMemo(() => {
    const list = [
      { id: "home", group: "Go to", label: "Home", icon: "home", hint: "G H", run: () => navigate("home") },
      { id: "explore", group: "Go to", label: "Explore", icon: "explore", hint: "G E", run: () => navigate("explore") },
      { id: "discussions", group: "Go to", label: "Discussions", icon: "chat", hint: "G D", run: () => navigate("discussions") },
      { id: "bookmarks", group: "Go to", label: "Bookmarks", icon: "bookmark", hint: "G B", run: () => navigate("bookmarks") },
      { id: "streak", group: "Go to", label: "Streak", icon: "streak", hint: "G S", run: () => navigate("streak") },
      { id: "new-solution", group: "Create", label: "Write a solution", icon: "plus", hint: "C", keywords: "post new", run: () => navigate("create", { kind: "solution" }) },
      { id: "new-discussion", group: "Create", label: "Start a discussion", icon: "chat", keywords: "post new question", run: () => navigate("create", { kind: "discussion" }) },
      { id: "theme", group: "Settings", label: theme.resolved === "dark" ? "Switch to light theme" : "Switch to dark theme", icon: theme.resolved === "dark" ? "sun" : "moon", keywords: "appearance mode", run: theme.toggle },
      { id: "shortcuts", group: "Settings", label: "Keyboard shortcuts", icon: "keyboard", hint: "?", run: () => setHelpOpen(true) },
      { id: "feedback", group: "Help", label: "Send feedback", icon: "feedback", run: () => app.setFeedbackOpen(true) },
      { id: "logout", group: "Account", label: "Sign out", icon: "logout", run: handleLogout },
    ];
    if (isAdmin) list.splice(5, 0, { id: "admin", group: "Go to", label: "Admin", icon: "shield", run: () => navigate("admin") });
    return list;
  }, [navigate, theme.resolved, theme.toggle, app, handleLogout, isAdmin]);

  if (me === undefined) return <BootScreen />;
  if (!me) return <LoginPage onLogin={app.setMe} />;

  const common = { me, stats, go: navigate, openPost: app.setModal, toast };

  return (
    <div className={`app${drawerOpen ? " sx-drawer-open" : ""}`}>
      <a className="sx-skip" href="#main-content">Skip to content</a>

      {!online && (
        <div className="sx-offline" role="status">
          <Icon name="offline" size={16} />
          You're offline. Changes won't save until you reconnect.
        </div>
      )}

      {/* display: contents on desktop, so the sidebar keeps its normal grid slot */}
      <div className="sx-sidebar-slot">
        <Sidebar view={view} go={navigate} admin={isAdmin}
          onFeedback={() => { setDrawerOpen(false); app.setFeedbackOpen(true); }} />
      </div>
      {drawerOpen && <button type="button" className="sx-scrim" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />}

      <div className="main">
        <TopBar me={me} stats={stats} onStreak={() => navigate("streak")} q={app.q} onSearch={app.onSearch}
          searchRef={app.searchRef} onCreate={() => navigate("create", { kind: "solution" })} onLogout={handleLogout} />
        <div className="content" id="main-content" ref={contentRef} tabIndex={-1}>
          <AppErrorBoundary resetKey={view}>
            <div className="sx-view" key={view}>
              {view === "home" && <HomePage {...common} title="home" />}
              {view === "discussions" && <HomePage {...common} title="discussions" />}
              {view === "bookmarks" && <HomePage {...common} title="bookmarks" />}
              {view === "explore" && <ExplorePage {...common} q={app.q} tag={app.tag} setTag={app.setTag} />}
              {view === "create" && <CreatePage {...common} kind={app.kind} onDone={handlePostCreated} />}
              {view === "streak" && <StreakPage {...common} />}
              {view === "admin" && isAdmin && <AdminPage />}
            </div>
          </AppErrorBoundary>
        </div>
      </div>

      <div className="sx-dock" role="toolbar" aria-label="App tools">
        {scrolled && (
          <button type="button" className="sx-dock-btn" aria-label="Back to top"
            onClick={() => contentRef.current?.scrollTo({ top: 0, behavior: "smooth" })}>
            <Icon name="up" />
          </button>
        )}
        <button type="button" className="sx-dock-btn"
          aria-label={theme.resolved === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={theme.toggle}>
          <Icon name={theme.resolved === "dark" ? "sun" : "moon"} />
        </button>
        <button type="button" className="sx-dock-btn" aria-label="Keyboard shortcuts" onClick={() => setHelpOpen(true)}>
          <Icon name="keyboard" />
        </button>
        <button type="button" className="sx-dock-btn is-wide" onClick={() => setPaletteOpen(true)}>
          <Icon name="command" />
          <span>Quick find</span>
        </button>
      </div>

      <MobileTabs view={view} onGo={navigate} onMore={() => setDrawerOpen((o) => !o)} menuOpen={drawerOpen} />

      <CommandPalette open={paletteOpen} actions={actions} onClose={() => setPaletteOpen(false)} />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      {app.feedbackOpen && <FeedbackDialog me={me} view={view} onClose={() => app.setFeedbackOpen(false)} />}
      {app.modal && <PostModal post={app.modal} me={me} onClose={() => app.setModal(null)} onDeleted={handleModalPostDeleted} />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <GlobalErrorWatcher />
      <AppShell />
    </ToastProvider>
  );
}
