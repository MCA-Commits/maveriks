import { useState } from "react";
import { api } from "../api";

const empty = { title: "", number: "", difficulty: "Medium", url: "", explanation: "", language: "", code: "" };

export default function PostForm({ onCreated }) {
  const [f, setF] = useState(empty);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const body = { ...f, number: f.number ? Number(f.number) : null, url: f.url || null, language: f.language || null, code: f.code || null };
      onCreated(await api.post("/posts", body));
      setF(empty);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <form className="card composer" onSubmit={submit}>
      <h2>Share today's problem</h2>
      <div className="row">
        <input required placeholder="Problem title, e.g. Two Sum" value={f.title} onChange={set("title")} />
        <input type="number" min="1" placeholder="LeetCode #" value={f.number} onChange={set("number")} className="narrow" />
        <select value={f.difficulty} onChange={set("difficulty")}>
          <option>Easy</option><option>Medium</option><option>Hard</option>
        </select>
      </div>
      <input placeholder="Problem link (optional)" value={f.url} onChange={set("url")} />
      <textarea required minLength={20} placeholder="Explain your approach in your own words: the intuition, the steps, the time and space cost." value={f.explanation} onChange={set("explanation")} />
      <div className="row">
        <input placeholder="Language" value={f.language} onChange={set("language")} className="narrow" />
      </div>
      <textarea className="code" placeholder="Your code (optional)" value={f.code} onChange={set("code")} />
      {err && <p className="error" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Publishing…" : "Publish"}</button>
    </form>
  );
}
