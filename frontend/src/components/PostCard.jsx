import { useEffect, useState } from "react";
import { api, ext, timeAgo } from "../api";
import { Av, Diff, Icon, Kind, Tags } from "./ui";
import Comments from "./Comments";
import ReportDialog from "./ReportDialog";

export default function PostCard({ post, me, onDeleted, startOpen = false, onTag }) {
  const [p, setP] = useState(post);
  const [open, setOpen] = useState(startOpen);
  const [reporting, setReporting] = useState(false);
  useEffect(() => setP(post), [post]);
  const mine = p.user.id === me.id;

  const vote = async () => setP({ ...p, ...(await api.post(`/posts/${p.id}/upvote`)) });
  const mark = async () => setP({ ...p, ...(await api.post(`/posts/${p.id}/bookmark`)) });
  const remove = async () => {
    if (confirm("Delete this post and all its comments?")) { await api.del(`/posts/${p.id}`); onDeleted?.(p.id); }
  };

  return (
    <article className="card post">
      <div className="byline">
        <Av u={p.user} />
        <div className="grow">
          <b className="hd">{p.user.name}</b> {p.user.department && <span className="chip kec">{p.user.department}</span>}
          <div className="mut">{p.user.handle} · {timeAgo(p.created_at)}</div>
        </div>
        {p.number && <span className="chip ref">{p.number}</span>}
        <Diff d={p.difficulty} /><Kind k={p.kind} />
      </div>
      <h2>{p.title}</h2>
      {p.url && <a className="ext" href={p.url} target="_blank" rel="noopener noreferrer">Open on LeetCode</a>}
      <div className="prose">{p.explanation}</div>
      {p.code && (
        <pre className="codeblk">
          <div className="codehead"><span>solution.{ext(p.language)}</span><span>{p.language}</span></div>
          <code>{p.code}</code>
        </pre>
      )}
      {(p.time_complexity || p.space_complexity) && (
        <div className="cx">
          {p.time_complexity && <span className="chip d-Easy">Time: {p.time_complexity}</span>}
          {p.space_complexity && <span className="chip k-question">Space: {p.space_complexity}</span>}
        </div>
      )}
      <Tags tags={p.tags} onTag={onTag} />
      <div className="actions">
        <button className={`act ${p.upvoted ? "on" : ""}`} onClick={vote} aria-pressed={p.upvoted}><Icon n="thumb_up" /> {p.upvotes}</button>
        <button className={`act ${open ? "on" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="chat_bubble" /> {p.comment_count}</button>
        <button className={`act ${p.bookmarked ? "on" : ""}`} onClick={mark} aria-pressed={p.bookmarked}><Icon n="bookmark" /> {p.bookmarked ? "Saved" : "Save"}</button>
        {mine ? <button className="act danger" onClick={remove}><Icon n="delete" /> Delete</button>
          : <button className="act danger" onClick={() => setReporting(true)}><Icon n="flag" /> Report</button>}
      </div>
      {reporting && <ReportDialog type="post" id={p.id} onClose={() => setReporting(false)} />}
      {open && <Comments postId={p.id} me={me} onCount={(n) => setP((x) => ({ ...x, comment_count: n }))} />}
    </article>
  );
}
