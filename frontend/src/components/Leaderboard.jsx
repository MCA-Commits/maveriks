import { useEffect, useState } from "react";
import { api } from "../api";

export default function Leaderboard() {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get("/stats/leaderboard").then(setRows).catch(() => setRows([])); }, []);
  if (!rows) return <p className="sub">Loading…</p>;
  if (!rows.length) return <p className="empty">Nobody has posted yet.</p>;
  return (
    <div className="card">
      {rows.map((r, i) => (
        <div className="lb" key={r.user.id}>
          <b>{i + 1}</b>
          {r.user.picture && <img src={r.user.picture} alt="" referrerPolicy="no-referrer" />}
          <div className="grow">
            {r.user.name}
            <div>{r.badges.map((b) => <span className="chip" key={b.days}>{b.name}</span>)}</div>
          </div>
          <div className="sub right"><b>{r.current}</b> day streak · best {r.best} · {r.posts} posts</div>
        </div>
      ))}
    </div>
  );
}
