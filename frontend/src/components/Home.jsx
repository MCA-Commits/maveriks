import { useEffect, useState } from "react";
import { api, qs } from "../api";
import { Icon } from "./ui";
import PostCard from "./PostCard";
import Rail from "./Rail";

const TABS = [["new", "Latest"], ["top", "Popular"], ["unanswered", "Unanswered"]];
const KINDS = [["", "All posts"], ["solution", "Solutions"], ["question", "Questions"], ["discussion", "Discussions"]];
const PAGE = 15;

export default function Home({ me, stats, go, openPost, title }) {
  const [sort, setSort] = useState("new");
  const [kind, setKind] = useState("");
  const [posts, setPosts] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const params = { sort, limit: PAGE,
    kind: title === "discussions" ? (kind || "question,discussion") : kind,
    bookmarked: title === "bookmarks" };
  const load = async (skip = 0) => {
    setLoading(true);
    const r = await api.get("/posts" + qs({ ...params, skip })).catch(() => []);
    setPosts((p) => (skip ? [...p, ...r] : r));
    setMore(r.length === PAGE); setLoading(false);
  };
  useEffect(() => { setKind(""); }, [title]);
  useEffect(() => { load(0); }, [sort, kind, title]);

  const kinds = title === "discussions" ? KINDS.filter(([k]) => k !== "solution") : KINDS;
  return (
    <div className="two">
      <div>
        <section className="card hero spread">
          <div>
            <span className="pillchip"><Icon n="school" /> KEC coding community</span>
            {title === "home" ? <h1>Welcome back, {me.name.split(" ")[0]}</h1>
              : <h1>{title === "bookmarks" ? "Saved posts" : "Discussions"}</h1>}
            <p>Share optimal algorithms, ask your doubts, and track your daily problem-solving streak.</p>
          </div>
          <div className="stack">
            <button className="btn primary" onClick={() => go("create", { kind: "solution" })}><Icon n="edit_note" /> Write solution</button>
            <button className="btn tonal" onClick={() => go("create", { kind: "question" })}><Icon n="help" /> Ask question</button>
          </div>
        </section>
        <div className="filters">
          <div className="seg">{TABS.map(([v, l]) => <button key={v} className={sort === v ? "on" : ""} onClick={() => setSort(v)}>{l}</button>)}</div>
          <div className="chips">{kinds.map(([v, l]) => (
            <button key={v} className={`fchip ${kind === v ? "on" : ""}`} onClick={() => setKind(v)}>{kind === v && <Icon n="check" />}{l}</button>))}</div>
        </div>
        {posts.map((p) => (
          <PostCard key={p.id} post={p} me={me} onTag={(t) => go("explore", { tag: t })}
            onDeleted={(id) => setPosts((x) => x.filter((y) => y.id !== id))} />
        ))}
        {!loading && !posts.length && (
          <p className="empty">{title === "bookmarks" ? "Nothing saved yet. Use Save on any post." : "No posts match. Be the first to write one."}</p>
        )}
        {more && <button className="btn tonal wide" disabled={loading} onClick={() => load(posts.length)}>Load more</button>}
      </div>
      <Rail me={me} stats={stats} go={go} openPost={openPost} />
    </div>
  );
}
