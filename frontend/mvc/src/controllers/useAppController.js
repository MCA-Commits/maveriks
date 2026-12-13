import { useCallback, useEffect, useRef, useState } from "react";
import { authModel } from "../models/authModel";
import { statsModel } from "../models/statsModel";

export function useAppController() {
  const [me, setMe] = useState(undefined); // undefined = loading, null = signed out
  const [stats, setStats] = useState(null);
  const [view, setView] = useState("home");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState("solution");
  const [modal, setModal] = useState(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const searchRef = useRef(null);

  const loadStats = useCallback(() => statsModel.mine().then(setStats).catch(() => {}), []);

  useEffect(() => { authModel.me().then(setMe).catch(() => setMe(null)); }, []);
  useEffect(() => { if (me) loadStats(); }, [me, loadStats]);
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") setModal(null);
    };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, []);

  const go = (v, o = {}) => {
    if ("tag" in o) setTag(o.tag);
    if (o.kind) setKind(o.kind);
    setView(v); scrollTo(0, 0);
  };
  const onSearch = (value) => { setQ(value); if (view !== "explore") setView("explore"); };
  const logout = async () => { await authModel.logout(); setMe(null); setStats(null); };
  const onPostCreated = () => { loadStats(); go("home"); };
  const onModalPostDeleted = () => { setModal(null); loadStats(); };

  return {
    me, setMe, stats, view, q, tag, setTag, kind, modal, setModal,
    feedbackOpen, setFeedbackOpen, searchRef,
    go, onSearch, logout, onPostCreated, onModalPostDeleted,
  };
}
