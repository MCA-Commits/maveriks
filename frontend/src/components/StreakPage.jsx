import { useEffect, useState } from "react";
import { api, daysBack, timeAgo } from "../api";
import { Diff, Icon } from "./ui";

const DESC = {
  7: "Publish daily for 7 straight calendar days.",
  30: "Publish without a break for 30 consecutive days.",
  50: "Reach 50 consecutive active days.",
  100: "Reach triple digits: 100 days straight.",
  200: "Unbroken publishing rhythm for 200 days.",
  365: "A full year without dropping the flame.",
};

function resetIn() {
  const ist = new Date(Date.now() + 5.5 * 3600e3);
  const ms = 86400e3 - (ist.getTime() % 86400e3);
  const p = (n) => String(Math.floor(n)).padStart(2, "0");
  return `${p(ms / 3600e3)}h ${p((ms % 3600e3) / 60e3)}m ${p((ms % 60e3) / 1e3)}s`;
}

export default function StreakPage({ me, stats: s }) {
  const [rank, setRank] = useState(null);
  const [left, setLeft] = useState(resetIn());
  useEffect(() => { api.get("/stats/leaderboard").then((b) => { const i = b.findIndex((r) => r.user.id === me.id); setRank(i < 0 ? null : i + 1); }).catch(() => {}); }, [me.id]);
  useEffect(() => { const t = setInterval(() => setLeft(resetIn()), 1000); return () => clearInterval(t); }, []);
  if (!s) return <p className="mut">Loading…</p>;

  const days = daysBack(365);
  const pad = new Date(days[0] + "T00:00:00Z").getUTCDay();
  const lvl = (n) => (n >= 4 ? 4 : n);
  const nextIdx = s.badges.findIndex((b) => !b.earned);

  return (
    <>
      <section className="card hero spread">
        <div>
          <span className="pillchip"><Icon n="schedule" /> Asia/Kolkata (IST)</span>
          <h1>Streak &amp; achievements</h1>
          <p>Streaks reset at 00:00 IST. Publish at least one post a day to keep your flame alive.</p>
        </div>
        <div className="card mini"><span className="mut">Reset countdown</span><b className="cy">{left}</b></div>
      </section>

      <div className="stats4">
        <div className="card"><span className="mut">Current streak</span><b>{s.current}<small> days</small></b><span className="gr">{s.posted_today ? "Posted today" : "No post yet today"}</span></div>
        <div className="card"><span className="mut">All-time record</span><b>{s.best}<small> days</small></b></div>
        <div className="card"><span className="mut">Total posts</span><b>{s.total_posts}</b><span className="mut">{s.active_days} active days</span></div>
        <div className="card"><span className="mut">KEC leaderboard</span><b>{rank ? "#" + rank : "—"}</b></div>
      </div>

      <section className="card">
        <h3><span>Coding activity, last 365 days</span><span className="legend mut">Less <i /><i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /> More</span></h3>
        <div className="heat365" aria-label="Posts per day, last 365 days">
          {Array.from({ length: pad }, (_, i) => <i key={"p" + i} className="pad" />)}
          {days.map((d) => <i key={d} title={`${d}: ${s.heatmap[d] || 0} posts`} className={`l${lvl(s.heatmap[d] || 0)}`} />)}
        </div>
      </section>

      <h2 className="sect">Milestone badges</h2>
      <div className="badgegrid">
        {s.badges.map((b, i) => {
          const state = b.earned ? "earned" : i === nextIdx ? "progress" : "locked";
          const pct = Math.min(100, Math.round((s.current / b.days) * 100));
          return (
            <div key={b.days} className={`card badge ${state}`}>
              <div className="spread"><span className="badgeicon"><Icon n={b.earned ? "workspace_premium" : state === "progress" ? "military_tech" : "lock"} /></span><span className={`chip ${b.earned ? "d-Easy" : state === "progress" ? "k-discussion" : "kec"}`}>{state}</span></div>
              <h3>{b.name}</h3><p className="mut">{DESC[b.days]}</p>
              {state === "progress" && <><div className="bar"><i style={{ width: pct + "%" }} /></div><div className="mut spread"><span>{s.current} / {b.days} days</span><span>{pct}%</span></div></>}
              {state === "locked" && <div className="mut">Target: {b.days} days</div>}
              {b.earned && <div className="gr">{b.days} / {b.days} days completed</div>}
            </div>
          );
        })}
      </div>

      <h2 className="sect">Recent activity log</h2>
      <section className="card">
        {s.recent.map((r) => (
          <div key={r.id} className="logrow">
            <div className="grow"><b className="hd">{r.number ? `LeetCode ${r.number}. ` : ""}{r.title}</b>
              <div className="mut">{r.kind}{r.language && ` · ${r.language}`}{r.time_complexity && ` · Time: ${r.time_complexity}`}{r.space_complexity && ` · Space: ${r.space_complexity}`}</div></div>
            <Diff d={r.difficulty} /><span className="mut">{timeAgo(r.created_at)}</span><span className="chip d-Easy">+1 streak day</span>
          </div>
        ))}
        {!s.recent.length && <p className="mut">No activity yet. Your first post starts the streak.</p>}
      </section>
    </>
  );
}
