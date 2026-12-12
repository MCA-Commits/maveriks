import { useEffect, useState } from "react";
import { api } from "../api";
import { Icon } from "./ui";

export default function Rail({ me, stats, go, openPost }) {
  const [top, setTop] = useState([]);
  const [board, setBoard] = useState([]);
  const [tags, setTags] = useState([]);
  useEffect(() => {
    api.get("/posts?sort=top&limit=4").then(setTop).catch(() => {});
    api.get("/stats/leaderboard").then(setBoard).catch(() => {});
    api.get("/stats/tags").then(setTags).catch(() => {});
  }, []);
  const s = stats;
  const next = s?.badges.find((b) => !b.earned);
  const pct = next ? Math.min(100, Math.round(((s?.current || 0) / next.days) * 100)) : 100;

  return (
    <div className="rail">
      <section className="card">
        <h3><span><Icon n="local_fire_department" /> Coding streak</span>
          <span className={`chip ${s?.posted_today ? "d-Easy" : "d-Medium"}`}>{s?.posted_today ? "Done today" : "Post today"}</span></h3>
        <div className="tiles">
          <div><b>{s?.current ?? 0}</b><span>Current days</span></div>
          <div><b>{s?.best ?? 0}</b><span>Personal best</span></div>
        </div>
        {next && (<>
          <div className="mut spread"><span>{next.name} badge</span><span>{pct}%</span></div>
          <div className="bar"><i style={{ width: pct + "%" }} /></div>
          <div className="mut right">{Math.max(0, next.days - (s?.current || 0))} days remaining</div>
        </>)}
        <button className="link" onClick={() => go("streak")}>Streak details <Icon n="arrow_forward" /></button>
      </section>
      <section className="card">
        <h3><span><Icon n="trending_up" /> Trending at KEC</span></h3>
        {top.map((p) => (
          <button key={p.id} className="row-btn" onClick={() => openPost(p)}>
            <span className="grow">{p.number ? p.number + ". " : ""}{p.title}</span>
            {p.difficulty ? <span className={`chip d-${p.difficulty}`}>{p.difficulty}</span> : <span className="mut">{p.upvotes} ▲</span>}
          </button>
        ))}
        {!top.length && <p className="mut">Nothing trending yet.</p>}
      </section>
      <section className="card">
        <h3><span><Icon n="leaderboard" /> Top active peers</span></h3>
        {board.slice(0, 5).map((r, i) => (
          <div key={r.user.id} className={`lbrow ${r.user.id === me.id ? "you" : ""}`}>
            <b>{i + 1}</b>
            <span className="grow">{r.user.name}{r.user.id === me.id && <small> (you)</small>}<div className="mut">{r.user.department || "KEC"}</div></span>
            <span className="chip k-question">{r.current} days</span>
          </div>
        ))}
        {!board.length && <p className="mut">No one on the board yet.</p>}
      </section>
      <section className="card">
        <h3><span>Popular topics</span></h3>
        <div className="tags">{tags.map((t) => <button key={t.tag} className="tagbtn" onClick={() => go("explore", { tag: t.tag })}>#{t.tag} <small>{t.count}</small></button>)}</div>
        {!tags.length && <p className="mut">Topics appear as people post.</p>}
      </section>
    </div>
  );
}
