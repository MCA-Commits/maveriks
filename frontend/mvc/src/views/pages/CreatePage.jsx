import { LANGS, POST_KINDS, TAGS } from "../../models/constants";
import { useCreateController } from "../../controllers/useCreateController";
import { Icon } from "../components/ui";

export default function CreatePage({ stats, kind: initKind, onDone }) {
  const c = useCreateController({ stats, kind: initKind, onDone });
  const { f, set, kind } = c;
  return (
    <div className="two">
      <div>
        <h1>Create a post</h1>
        <div className="seg">{POST_KINDS.map((k) => <button key={k} className={kind === k ? "on" : ""} onClick={() => c.setKind(k)}>{k}</button>)}</div>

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
          <label>{c.solution ? "Explain your approach in your own words" : "Write your post"} <span className="mut">{f.body.length} / 5000</span>
            <textarea className="body" maxLength={5000} placeholder="Intuition, steps, edge cases…" value={f.body} onChange={set("body")} /></label>
        </section>
        <section className="card">
          <div className="spread"><b className="hd">Implementation buffer</b>
            <select value={f.language} onChange={set("language")}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></div>
          <div className="codewrap">
            <pre className="gutter" ref={c.gutter}>{Array.from({ length: c.lines }, (_, i) => String(i + 1).padStart(2, "0")).join("\n")}</pre>
            <textarea className="code" spellCheck={false} maxLength={8000} placeholder="Paste your code (optional)" value={f.code}
              onChange={set("code")} onScroll={c.syncGutter} />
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
            {[...new Set([...TAGS, ...f.tags])].map((t) => <button key={t} className={`fbtn ${f.tags.includes(t) ? "on" : ""}`} onClick={() => c.toggle(t)}>{t}{f.tags.includes(t) ? " ✓" : " +"}</button>)}
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <input placeholder="Add custom tag" value={c.custom} onChange={(e) => c.setCustom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && c.addCustom()} />
            <button className="btn" onClick={c.addCustom}>Add</button>
          </div>
        </section>
        {c.err && <p className="error" role="alert">{c.err}</p>}
        <div className="publishbar">
          <span className="mut">{c.saved ? "● Draft auto-saved on this device" : ""}<br />
            <span className="gr">{stats?.posted_today ? "Today is already counted for your streak." : `Publishing will extend your streak to ${c.streak + 1} days.`}</span></span>
          <button className="btn primary" disabled={c.busy} onClick={c.publish}><Icon n="send" /> {c.busy ? "Publishing…" : "Publish post"}</button>
        </div>
      </div>
      <div className="rail">
        <section className="card">
          <h3>Streak protocol</h3>
          <div className="bignum"><b>{c.streak}</b><span>days</span></div>
          <div className="weekhead mut"><span>This week</span></div>
          <div className="week">{c.week.map((d) => (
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
