import { useEffect, useRef, useState } from "react";
import { api, LANGS, TAGS, todayIST } from "../api";
import { Icon } from "./ui";

const KINDS = ["solution", "question", "discussion"];
const DRAFT = "leetblog-draft";
function week(heat) {
  const ist = todayIST();
  const [y, m, d] = ist.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const k = new Date(Date.UTC(y, m - 1, d - dow + i)).toISOString().slice(0, 10);
    return { k, l: "MTWTFSS"[i], on: !!(heat && heat[k]), today: k === ist };
  });
}
const blank = { number: "", url: "", title: "", body: "", difficulty: "Medium", language: "Python 3", code: "", tc: "", sc: "", tags: [] };

export default function Create({ stats, kind: initKind, onDone }) {
  const [kind, setKind] = useState(initKind);
  const [f, setF] = useState(() => { try { return { ...blank, ...JSON.parse(localStorage.getItem(DRAFT)) }; } catch { return blank; } });
  const [custom, setCustom] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const gutter = useRef(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { const t = setTimeout(() => { localStorage.setItem(DRAFT, JSON.stringify(f)); setSaved(true); }, 600); return () => clearTimeout(t); }, [f]);

  const toggle = (t) => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : f.tags.length < 6 ? [...f.tags, t] : f.tags });
  const addCustom = () => { const t = custom.trim().replace(/^#/, ""); if (t) toggle(t); setCustom(""); };
  const lines = Math.max(10, f.code.split("\n").length);
  const solution = kind === "solution";

  const publish = async () => {
    setErr("");
    if (f.title.trim().length < 2) return setErr("Add a headline (at least 2 characters).");
    if (f.body.trim().length < 20) return setErr(`Your explanation needs at least 20 characters (you have ${f.body.trim().length}).`);
    if (f.number && Number(f.number) < 1) return setErr("LeetCode # must be 1 or higher.");
    setBusy(true);
    try {
      await api.post("/posts", {
        kind, title: f.title.trim(), number: f.number ? Number(f.number) : null,
        difficulty: kind === "discussion" ? null : f.difficulty, url: f.url || null, explanation: f.body.trim(),
        language: f.code ? f.language : null, code: f.code || null,
        time_complexity: f.tc || null, space_complexity: f.sc || null, tags: f.tags,
      });
      localStorage.removeItem(DRAFT); onDone();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const cur = stats?.current ?? 0;

  return (
    <div className="two">
      <div>
        <h1>Create a post</h1>
        <div className="seg">{KINDS.map((k) => <button key={k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{k}</button>)}</div>

        <section className="card">
          <div className="row">
            <label>LeetCode #<input type="number" min="1" placeholder="15" value={f.number} onChange={set("number")} /></label>
            <label>Problem link<input placeholder="https://leetcode.com/problems/…" value={f.url} onChange={set("url")} /></label>
            {kind !== "discussion" && <label>Difficulty<select value={f.difficulty} onChange={set("difficulty")}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>}
          </div>
        </section>
        <section className="card">
          <label>Headline <span className="mut">{f.title.length} / 120</span>
            <input maxLength={120} placeholder="Optimized two-pointer after sorting with O(n²) time" value={f.title} onChange={set("title")} /></label>
          <label>{solution ? "Explain your approach in your own words" : "Write your post"} <span className="mut">{f.body.length} / 5000</span>
            <textarea className="body" maxLength={5000} placeholder="Intuition, steps, edge cases…" value={f.body} onChange={set("body")} /></label>
        </section>
        <section className="card">
          <div className="spread"><b className="hd">Implementation buffer</b>
            <select value={f.language} onChange={set("language")}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></div>
          <div className="codewrap">
            <pre className="gutter" ref={gutter}>{Array.from({ length: lines }, (_, i) => String(i + 1).padStart(2, "0")).join("\n")}</pre>
            <textarea className="code" spellCheck={false} maxLength={8000} placeholder="Paste your code (optional)" value={f.code}
              onChange={set("code")} onScroll={(e) => (gutter.current.scrollTop = e.target.scrollTop)} />
          </div>
        </section>
        <section className="card">
          <div className="row">
            <label>Time complexity<input placeholder="O(n^2)" maxLength={40} value={f.tc} onChange={set("tc")} /></label>
            <label>Space complexity<input placeholder="O(1) auxiliary" maxLength={40} value={f.sc} onChange={set("sc")} /></label>
          </div>
        </section>
        <section className="card">
          <div className="spread"><b className="hd">Topic tags</b><span className="mut">{f.tags.length} / 6</span></div>
          <div className="tags">
            {[...new Set([...TAGS, ...f.tags])].map((t) => <button key={t} className={`fbtn ${f.tags.includes(t) ? "on" : ""}`} onClick={() => toggle(t)}>{t}{f.tags.includes(t) ? " ✓" : " +"}</button>)}
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <input placeholder="Add custom tag" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCustom()} />
            <button className="btn" onClick={addCustom}>Add</button>
          </div>
        </section>
        {err && <p className="error" role="alert">{err}</p>}
        <div className="publishbar">
          <span className="mut">{saved ? "● Draft auto-saved on this device" : ""}<br />
            <span className="gr">{stats?.posted_today ? "Today is already counted for your streak." : `Publishing will extend your streak to ${cur + 1} days.`}</span></span>
          <button className="btn primary" disabled={busy} onClick={publish}><Icon n="send" /> {busy ? "Publishing…" : "Publish post"}</button>
        </div>
      </div>
      <div className="rail">
        <section className="card">
          <h3>Streak protocol</h3>
          <div className="bignum"><b>{cur}</b><span>days</span></div>
          <div className="weekhead mut"><span>This week</span></div>
          <div className="week">{week(stats?.heatmap).map((d) => (
            <span key={d.k} className={`day ${d.on ? "done" : ""} ${d.today ? "today" : ""}`}>{d.l}<i>{d.on ? <Icon n="check" /> : d.today ? <Icon n="edit" /> : ""}</i></span>))}</div>
          <p className="mut">Posting a solution, question or discussion counts for today (IST calendar day).</p>
        </section>
        <section className="card">
          <h3>Post quality checks</h3>
          <ul className="checks">
            <li>Say why the approach works, not just what the code does.</li>
            <li>State time and space complexity, worst case.</li>
            <li>Call out edge cases: duplicates, overflow, empty input.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
