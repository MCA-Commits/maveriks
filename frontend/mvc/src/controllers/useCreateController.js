import { useEffect, useRef, useState } from "react";
import { postModel, draftStore } from "../models/postModel";
import { currentWeek } from "../models/dateUtils";

const blank = { number: "", url: "", title: "", body: "", difficulty: "Medium", language: "Python 3", code: "", tc: "", sc: "", tags: [] };

export function useCreateController({ stats, kind: initKind, onDone }) {
  const [kind, setKind] = useState(initKind);
  const [f, setF] = useState(() => draftStore.load(blank));
  const [custom, setCustom] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const gutter = useRef(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => {
    const t = setTimeout(() => { draftStore.save(f); setSaved(true); }, 600);
    return () => clearTimeout(t);
  }, [f]);

  const toggle = (t) => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : f.tags.length < 6 ? [...f.tags, t] : f.tags });
  const addCustom = () => { const t = custom.trim().replace(/^#/, ""); if (t) toggle(t); setCustom(""); };
  const syncGutter = (e) => { if (gutter.current) gutter.current.scrollTop = e.target.scrollTop; };

  const publish = async () => {
    setErr("");
    const problem = postModel.validateDraft(f);
    if (problem) return setErr(problem);
    setBusy(true);
    try {
      await postModel.create(postModel.fromDraft(kind, f));
      draftStore.clear(); onDone();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return {
    kind, setKind, f, set, custom, setCustom, err, busy, saved, gutter, syncGutter,
    toggle, addCustom, publish,
    lines: Math.max(10, f.code.split("\n").length),
    solution: kind === "solution",
    streak: stats?.current ?? 0,
    week: currentWeek(stats?.heatmap),
  };
}
