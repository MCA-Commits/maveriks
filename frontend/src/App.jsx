import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Av, Icon, StreakPill, ThemeToggle } from "./components/ui";
import Login from "./components/Login";
import Sidebar from "./components/Sidebar";
import Home from "./components/Home";
import Explore from "./components/Explore";
import Create from "./components/Create";
import StreakPage from "./components/StreakPage";
import PostCard from "./components/PostCard";
import Admin from "./components/Admin";
import Feedback from "./components/Feedback";

export default function App() {
  const [me, setMe] = useState(undefined); // undefined = loading, null = signed out
  const [stats, setStats] = useState(null);
  const [view, setView] = useState("home");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState("solution");
  const [modal, setModal] = useState(null);
  const [fb, setFb] = useState(false);
  const search = useRef(null);

  const loadStats = useCallback(() => api.get("/stats/me").then(setStats).catch(() => {}), []);
  useEffect(() => { api.get("/auth/me").then(setMe).catch(() => setMe(null)); }, []);
  useEffect(() => { if (me) loadStats(); }, [me, loadStats]);
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); search.current?.focus(); }
      if (e.key === "Escape") setModal(null);
    };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, []);

  if (me === undefined) return <div className="boot">Loading…</div>;
  if (!me) return <Login onLogin={setMe} />;

  const go = (v, o = {}) => {
    if ("tag" in o) setTag(o.tag);
    if (o.kind) setKind(o.kind);
    setView(v); scrollTo(0, 0);
  };
  const logout = async () => { await api.post("/auth/logout"); setMe(null); setStats(null); };
  const common = { me, stats, go, openPost: setModal };

  return (
    <div className="app">
      <Sidebar view={view} go={go} admin={me.is_admin} onFeedback={() => setFb(true)} />
      <div className="main">
        <header className="top">
          <label className="search"><Icon n="search" />
            <input ref={search} placeholder="Search problems, solutions, tags…" aria-label="Search"
              value={q} onChange={(e) => { setQ(e.target.value); if (view !== "explore") setView("explore"); }} />
            <kbd>Ctrl K</kbd></label>
          <button className="btn primary" onClick={() => go("create", { kind: "solution" })}><Icon n="edit" /> Create post</button>
          <StreakPill stats={stats} onClick={() => go("streak")} />
          <ThemeToggle />
          <div className="me"><Av u={me} /><div><b>{me.name}</b><small>{me.handle}</small></div>
            <button className="iconbtn" title="Sign out" aria-label="Sign out" onClick={logout}><Icon n="logout" /></button></div>
        </header>
        <div className="content">
          {view === "home" && <Home {...common} title="home" />}
          {view === "discussions" && <Home {...common} title="discussions" />}
          {view === "bookmarks" && <Home {...common} title="bookmarks" />}
          {view === "explore" && <Explore {...common} q={q} tag={tag} setTag={setTag} />}
          {view === "create" && <Create {...common} kind={kind} onDone={() => { loadStats(); go("home"); }} />}
          {view === "streak" && <StreakPage {...common} />}
          {view === "admin" && me.is_admin && <Admin />}
        </div>
      </div>
      {fb && <Feedback me={me} view={view} onClose={() => setFb(false)} />}
      {modal && (
        <div className="modal" onClick={() => setModal(null)}>
          <div className="modal-body" onClick={(e) => e.stopPropagation()}>
            <button className="btn tonal small close" onClick={() => setModal(null)}><Icon n="close" /> Close</button>
            <PostCard post={modal} me={me} startOpen onDeleted={() => { setModal(null); loadStats(); }} />
          </div>
        </div>
      )}
    </div>
  );
}
