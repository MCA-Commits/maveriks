import { useState } from "react";

export const Icon = ({ n }) => <span className="ms" aria-hidden="true">{n}</span>;
const hue = (name = "") => [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
export const Av = ({ u, size = 36 }) => (
  <span className="av" style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${hue(u?.name)} 42% 34%)` }}>{(u?.name || "?").slice(0, 1).toUpperCase()}</span>
);
export const Diff = ({ d }) => (d ? <span className={`chip d-${d}`}>{d}</span> : null);
export const Kind = ({ k }) => <span className={`chip k-${k}`}>{k}</span>;
export const Tags = ({ tags, onTag }) => (
  <div className="tags">{tags.map((t) => <button key={t} className="tagbtn" onClick={() => onTag?.(t)}>#{t}</button>)}</div>
);

/* Time-of-day greeting for the home hero. */
export const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 22 ? "Good evening" : "Late-night coding";
};

/* The seven days of the current IST week, marked from the stats heatmap. */
const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
export function weekDays(heat) {
  const t = istToday();
  const [y, m, d] = t.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const k = new Date(Date.UTC(y, m - 1, d - dow + i)).toISOString().slice(0, 10);
    return { k, l: "MTWTFSS"[i], on: !!(heat && heat[k]), today: k === t, future: k > t };
  });
}
export const WeekDots = ({ heat, className = "" }) => (
  <div className={`weekdots ${className}`} role="img" aria-label="Posting days this week">
    {weekDays(heat).map((d) => (
      <span key={d.k} className={`wd ${d.on ? "done" : ""} ${d.today ? "today" : ""} ${d.future ? "future" : ""}`}>
        <i>{d.on ? <Icon n="local_fire_department" /> : null}</i>{d.l}
      </span>
    ))}
  </div>
);

/* Streak counter that lives in the top bar. */
export const StreakPill = ({ stats, onClick }) => (
  <button type="button" className={`streakpill ${stats?.posted_today ? "done" : ""}`} onClick={onClick}
    title={stats?.posted_today ? "You've posted today" : "Post today to keep your streak"}
    aria-label={`${stats?.current ?? 0} day streak. ${stats?.posted_today ? "Posted today." : "Not posted today."}`}>
    <Icon n="local_fire_department" /><b>{stats?.current ?? 0}</b>
    <span>{stats?.posted_today ? "day streak" : "Post today"}</span>
  </button>
);

/* Long explanations start clamped so the feed stays scannable. */
export function ClampText({ text, limit = 380 }) {
  const long = text.length > limit || text.split("\n").length > 7;
  const [open, setOpen] = useState(!long);
  return (
    <div className="proseWrap">
      <div className={`prose ${open ? "" : "clamp"}`}>{text}</div>
      {long && <button type="button" className="link more" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Show less" : "Read more"}</button>}
    </div>
  );
}

/* Password field with a show/hide switch. */
export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <span className="pw">
      <input {...props} type={show ? "text" : "password"} />
      <button type="button" className="iconbtn" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
        <Icon n={show ? "visibility_off" : "visibility"} />
      </button>
    </span>
  );
}

/* Code block with window chrome and a copy button. */
export function CodeBlock({ code, language, file }) {
  const [copied, setCopied] = useState(false);
  const total = code.split("\n").length;
  const long = total > 16;
  const [full, setFull] = useState(!long);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="codeblk">
      <div className="codehead">
        <span className="dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="fname">{file}</span>
        <span className="lang">{language}</span>
        <button type="button" className="copybtn" onClick={copy} aria-label="Copy code">
          <Icon n={copied ? "check" : "content_copy"} />{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <code className={full ? "" : "folded"} tabIndex={0}>{code}</code>
      {long && (
        <button type="button" className="unfold" onClick={() => setFull(!full)} aria-expanded={full}>
          <Icon n={full ? "unfold_less" : "unfold_more"} />{full ? "Collapse code" : `Show all ${total} lines`}
        </button>
      )}
    </div>
  );
}

/* Light / dark switch. The saved choice is applied before first paint by index.html. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("leetblog-theme", next); } catch { /* storage blocked */ }
    setTheme(next);
  };
  return (
    <button type="button" className="iconbtn" onClick={flip} title="Switch theme" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
      <Icon n={theme === "dark" ? "light_mode" : "dark_mode"} />
    </button>
  );
}

/* Loading placeholders (list of post cards, or a grid of tiles). */
export function PostSkeletons({ grid = false, count = 3 }) {
  const card = (i) => (
    <div key={i} className="card skcard" aria-hidden="true">
      <div className="spread" style={{ justifyContent: "flex-start" }}>
        <span className="sk av2" />
        <div className="grow" style={{ display: "grid", gap: 6 }}><span className="sk" style={{ width: "40%" }} /><span className="sk" style={{ width: "25%", height: 10 }} /></div>
      </div>
      <span className="sk" style={{ width: "75%", height: 20 }} />
      <span className="sk" /><span className="sk" style={{ width: "90%" }} />
      {!grid && <span className="sk" style={{ width: "60%" }} />}
    </div>
  );
  const items = Array.from({ length: count }, (_, i) => card(i));
  return grid ? <div className="skgrid" role="status" aria-label="Loading">{items}</div> : <div role="status" aria-label="Loading">{items}</div>;
}

/* Left panel on the sign-in screen. */
export const BrandPanel = () => (
  <section className="brand">
    <span className="logomark"><Icon n="code" /></span>
    <h2>Solve one problem a day. Keep the streak.</h2>
    <p>The place for Kongu students to share LeetCode solutions, ask doubts and learn from each other.</p>
    <div className="demo" aria-hidden="true">
      <div className="demohead"><Icon n="local_fire_department" /><b>5</b><span>day streak</span></div>
      <div className="weekdots"><span className="wd done"><i><Icon n="local_fire_department" /></i>M</span><span className="wd done"><i><Icon n="local_fire_department" /></i>T</span><span className="wd done"><i><Icon n="local_fire_department" /></i>W</span><span className="wd done"><i><Icon n="local_fire_department" /></i>T</span><span className="wd done today"><i><Icon n="local_fire_department" /></i>F</span><span className="wd future"><i />S</span><span className="wd future"><i />S</span></div>
    </div>
    <ul className="perks">
      <li><Icon n="edit_note" /><div><span>Write and explain</span><small>Share solutions with their time and space cost</small></div></li>
      <li><Icon n="workspace_premium" /><div><span>Earn badges</span><small>Milestones at 7, 30, 50, 100, 200 and 365 days</small></div></li>
      <li><Icon n="forum" /><div><span>Learn together</span><small>Upvote, comment, and reply with a voice note</small></div></li>
    </ul>
  </section>
);
