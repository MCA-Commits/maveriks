import { useEffect, useMemo, useRef, useState } from "react";
import { api, LANGS, TAGS, todayIST } from "../api";
import { Icon } from "./ui";

const KINDS = ["solution", "question", "discussion"];
const KIND_HINT = {
  solution: "Share an approach that works, with complexity and code.",
  question: "Stuck on a problem? Describe what you tried.",
  discussion: "Open a topic: patterns, contests, interview prep.",
};
const DRAFT = "leetblog-draft";
const MAX_TAGS = 6;
const MIN_TITLE = 2;
const MIN_BODY = 20;
const TAB = "    ";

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

const loadDraft = () => {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT));
    return d ? { ...blank, ...d } : blank;
  } catch { return blank; }
};
const isBlank = (f) => JSON.stringify(f) === JSON.stringify(blank);
const validUrl = (u) => { try { const x = new URL(u); return x.protocol === "http:" || x.protocol === "https:"; } catch { return false; } };
const words = (s) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export default function Create({ stats, kind: initKind, onDone }) {
  const [kind, setKind] = useState(initKind || "solution");
  const [f, setF] = useState(loadDraft);
  const [restored] = useState(() => !isBlank(loadDraft()));
  const [showRestored, setShowRestored] = useState(restored);
  const [custom, setCustom] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState("write");
  const [touched, setTouched] = useState({});
  const gutter = useRef(null);

  const set = (k) => (e) => { const v = e.target.value; setSaved(false); setErr(""); setF((x) => ({ ...x, [k]: v })); };
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (isBlank(f)) localStorage.removeItem(DRAFT);
        else { localStorage.setItem(DRAFT, JSON.stringify(f)); setSaved(true); }
      } catch { /* storage unavailable */ }
    }, 600);
    return () => clearTimeout(t);
  }, [f]);

  // Warn before leaving with unsaved edits in flight.
  useEffect(() => {
    const h = (e) => { if (!saved && !isBlank(f)) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [saved, f]);

  const toggle = (t) => setF((x) => ({
    ...x,
    tags: x.tags.includes(t) ? x.tags.filter((y) => y !== t) : x.tags.length < MAX_TAGS ? [...x.tags, t] : x.tags,
  }));
  const addCustom = () => {
    const t = custom.trim().replace(/^#/, "").slice(0, 30);
    if (t && !f.tags.some((x) => x.toLowerCase() === t.toLowerCase())) toggle(t);
    setCustom("");
  };

  const discard = () => {
    if (!window.confirm("Discard this draft? This cannot be undone.")) return;
    localStorage.removeItem(DRAFT);
    setF(blank); setShowRestored(false); setErr(""); setTouched({});
  };

  const lines = Math.max(10, f.code.split("\n").length);
  const solution = kind === "solution";
  const atTagLimit = f.tags.length >= MAX_TAGS;

  // Field-level problems, shown after a field is touched or on publish.
  const problems = useMemo(() => {
    const p = {};
    if (f.title.trim().length < MIN_TITLE) p.title = `Add a headline (at least ${MIN_TITLE} characters).`;
    if (f.body.trim().length < MIN_BODY) p.body = `Explanation needs at least ${MIN_BODY} characters (you have ${f.body.trim().length}).`;
    if (f.number && (!Number.isInteger(Number(f.number)) || Number(f.number) < 1)) p.number = "LeetCode # must be a whole number, 1 or higher.";
    if (f.url && !validUrl(f.url)) p.url = "Enter a full link starting with https://";
    return p;
  }, [f.title, f.body, f.number, f.url]);
  const show = (k) => touched[k] && problems[k];

  const publish = async () => {
    setErr("");
    const first = Object.keys(problems)[0];
    if (first) {
      setTouched({ title: true, body: true, number: true, url: true });
      setTab("write");
      return setErr(problems[first]);
    }
    setBusy(true);
    try {
      await api.post("/posts", {
        kind, title: f.title.trim(), number: f.number ? Number(f.number) : null,
        difficulty: kind === "discussion" ? null : f.difficulty, url: f.url.trim() || null, explanation: f.body.trim(),
        language: f.code ? f.language : null, code: f.code || null,
        time_complexity: f.tc.trim() || null, space_complexity: f.sc.trim() || null, tags: f.tags,
      });
      localStorage.removeItem(DRAFT); onDone();
    } catch (e) { setErr(e?.message || "Could not publish. Try again."); }
    setBusy(false);
  };

  // Ctrl/⌘ + Enter publishes from anywhere on the page.
  useEffect(() => {
    const h = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !busy) { e.preventDefault(); publish(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  // Tab inserts spaces in the code box; Shift+Tab or Escape then Tab leaves it.
  const onCodeKey = (e) => {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.target, s = el.selectionStart, en = el.selectionEnd;
    const next = f.code.slice(0, s) + TAB + f.code.slice(en);
    setSaved(false);
    setF((x) => ({ ...x, code: next }));
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + TAB.length; });
  };

  const cur = stats?.current ?? 0;
  const wk = week(stats?.heatmap);
  const doneThisWeek = wk.filter((d) => d.on).length;
  const readMin = Math.max(1, Math.round(words(f.body) / 200));

  return (
    <div className="two">
      <div>
        <h1>Create a post</h1>
        <div className="seg" role="tablist" aria-label="Post type">
          {KINDS.map((k) => (
            <button key={k} role="tab" aria-selected={kind === k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{k}</button>
          ))}
        </div>
        <p className="mut">{KIND_HINT[kind]}</p>

        {showRestored && (
          <div className="card spread" role="status">
            <span><Icon n="history" /> We restored your last draft from this device.</span>
            <span>
              <button className="btn" onClick={discard}><Icon n="delete" /> Discard</button>{" "}
              <button className="btn" aria-label="Dismiss" onClick={() => setShowRestored(false)}><Icon n="close" /></button>
            </span>
          </div>
        )}

        <section className="card">
          <div className="row">
            <label>LeetCode #
              <input type="number" min="1" step="1" placeholder="15" value={f.number} onChange={set("number")} onBlur={blur("number")} aria-invalid={!!show("number")} /></label>
            <label>Problem link
              <input type="url" placeholder="https://leetcode.com/problems/…" value={f.url} onChange={set("url")} onBlur={blur("url")} aria-invalid={!!show("url")} /></label>
            {kind !== "discussion" && (
              <label>Difficulty
                <select value={f.difficulty} onChange={set("difficulty")}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
            )}
          </div>
          {show("number") && <p className="error" role="alert">{problems.number}</p>}
          {show("url") && <p className="error" role="alert">{problems.url}</p>}
        </section>

        <section className="card">
          <label>Headline <span className="mut">{f.title.length} / 120</span>
            <input maxLength={120} placeholder="Optimized two-pointer after sorting with O(n²) time" value={f.title}
              onChange={set("title")} onBlur={blur("title")} aria-invalid={!!show("title")} /></label>
          {show("title") && <p className="error" role="alert">{problems.title}</p>}

          <div className="spread">
            <div className="seg" role="tablist" aria-label="Editor mode">
              <button role="tab" aria-selected={tab === "write"} className={tab === "write" ? "on" : ""} onClick={() => setTab("write")}><Icon n="edit" /> Write</button>
              <button role="tab" aria-selected={tab === "preview"} className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}><Icon n="visibility" /> Preview</button>
            </div>
            <span className="mut">{words(f.body)} words · ~{readMin} min read · {f.body.length} / 5000</span>
          </div>

          {tab === "write" ? (
            <label>{solution ? "Explain your approach in your own words" : "Write your post"}
              <textarea className="body" maxLength={5000} placeholder={solution ? "Intuition, steps, edge cases…" : "What do you want to ask or discuss?"}
                value={f.body} onChange={set("body")} onBlur={blur("body")} aria-invalid={!!show("body")} /></label>
          ) : (
            <div className="card" aria-live="polite">
              <h3>{f.title || "Untitled post"}</h3>
              <p style={{ whiteSpace: "pre-wrap" }}>{f.body || <span className="mut">Nothing to preview yet.</span>}</p>
              {f.code && <pre className="code" style={{ overflowX: "auto" }}>{f.code}</pre>}
              <div className="cx">
                {f.tc && <span className="chip mono">Time: {f.tc}</span>}
                {f.sc && <span className="chip mono">Space: {f.sc}</span>}
                {f.code && <span className="chip mono">{f.language}</span>}
                {f.tags.map((t) => <span key={t} className="chip">#{t}</span>)}
              </div>
            </div>
          )}
          {show("body") && <p className="error" role="alert">{problems.body}</p>}
        </section>

        <section className="card">
          <div className="spread">
            <b className="hd">Implementation buffer</b>
            <span>
              <span className="mut">{f.code.length} / 8000 &nbsp;</span>
              <select aria-label="Language" value={f.language} onChange={set("language")}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select>
            </span>
          </div>
          <div className="codewrap">
            <pre className="gutter" ref={gutter} aria-hidden="true">{Array.from({ length: lines }, (_, i) => String(i + 1).padStart(2, "0")).join("\n")}</pre>
            <textarea className="code" spellCheck={false} maxLength={8000} placeholder="Paste your code (optional)" value={f.code}
              aria-label="Code" onChange={set("code")} onKeyDown={onCodeKey}
              onScroll={(e) => { if (gutter.current) gutter.current.scrollTop = e.target.scrollTop; }} />
          </div>
          <p className="mut">Tab inserts spaces. Press Esc, then Tab, to move to the next field.</p>
        </section>

        <section className="card">
          <div className="row">
            <label>Time complexity<input placeholder="O(n^2)" maxLength={40} value={f.tc} onChange={set("tc")} /></label>
            <label>Space complexity<input placeholder="O(1) auxiliary" maxLength={40} value={f.sc} onChange={set("sc")} /></label>
          </div>
        </section>

        <section className="card">
          <div className="spread"><b className="hd">Topic tags</b><span className="mut">{f.tags.length} / {MAX_TAGS}</span></div>
          <div className="tags">
            {[...new Set([...TAGS, ...f.tags])].map((t) => {
              const on = f.tags.includes(t);
              return (
                <button key={t} aria-pressed={on} disabled={!on && atTagLimit} className={`fbtn ${on ? "on" : ""}`} onClick={() => toggle(t)}>
                  {t}{on ? " ✓" : " +"}
                </button>
              );
            })}
          </div>
          {atTagLimit && <p className="mut">Tag limit reached. Remove one to add another.</p>}
          <div className="row" style={{ marginTop: 8 }}>
            <input placeholder="Add custom tag" aria-label="Custom tag" maxLength={30} value={custom} disabled={atTagLimit}
              onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} />
            <button className="btn" onClick={addCustom} disabled={!custom.trim() || atTagLimit}>Add</button>
          </div>
        </section>

        {err && <p className="error" role="alert">{err}</p>}
        <div className="publishbar">
          <span className="mut">
            {saved ? "● Draft auto-saved on this device" : !isBlank(f) ? "Saving…" : ""}
            {!isBlank(f) && <> <button className="btn" onClick={discard}>Discard draft</button></>}
            <br />
            <span className="gr">{stats?.posted_today ? "Today is already counted for your streak." : `Publishing will extend your streak to ${cur + 1} days.`}</span>
          </span>
          <button className="btn primary" disabled={busy} onClick={publish} title="Ctrl/⌘ + Enter">
            <Icon n="send" /> {busy ? "Publishing…" : "Publish post"}
          </button>
        </div>
      </div>

      <div className="rail">
        <section className="card">
          <h3>Streak protocol</h3>
          <div className="bignum"><b>{cur}</b><span>{cur === 1 ? "day" : "days"}</span></div>
          <div className="weekhead mut"><span>This week · {doneThisWeek} / 7</span></div>
          <div className="week">{wk.map((d) => (
            <span key={d.k} className={`day ${d.on ? "done" : ""} ${d.today ? "today" : ""}`}>{d.l}<i>{d.on ? <Icon n="check" /> : d.today ? <Icon n="edit" /> : ""}</i></span>))}</div>
          <p className="mut">Posting a solution, question or discussion counts for today (IST calendar day).</p>
        </section>

        <section className="card">
          <h3>Post quality checks</h3>
          <ul className="checks">
            <li>
              {f.body.trim().length >= MIN_BODY ? <Icon n="check_circle" /> : null} Say why the approach works, not just what the code does.
            </li>
            <li>
              {f.tc && f.sc ? <Icon n="check_circle" /> : null} State time and space complexity, worst case.
            </li>
            <li>
              {/(edge|duplicate|overflow|empty|null)/i.test(f.body) ? <Icon n="check_circle" /> : null} Call out edge cases: duplicates, overflow, empty input.
            </li>
            <li>
              {f.tags.length ? <Icon n="check_circle" /> : null} Add at least one topic tag so others can find it.
            </li>
          </ul>
          <p className="mut">These update as you write. They’re guidance, not requirements.</p>
        </section>
      </div>
    </div>
  );
}
