import { useEffect, useState } from "react";
import { api, qs } from "../api";
import { greeting, Icon, PostSkeletons, WeekDots } from "./ui";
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
          <div className="grow">
            {title === "home" ? (<>
              <h1>{greeting()}, {me.name.split(" ")[0]}</h1>
              <p className="status">{stats?.posted_today
                ? `You've posted today. Your streak is safe at ${stats.current} ${stats.current === 1 ? "day" : "days"}.`
                : stats?.current > 0 ? `Post today to keep your ${stats.current}-day streak going.`
                : "Post your first problem today to start a streak."}</p>
            </>) : (<>
              <h1>{title === "bookmarks" ? "Saved posts" : "Discussions"}</h1>
              <p>{title === "bookmarks" ? "Posts you saved to read again." : "Questions and conversations from the KEC community."}</p>
            </>)}
          </div>
          <div className="herocta">
            {title === "home" && <WeekDots heat={stats?.heatmap} />}
            <div className="btns">
              <button className="btn primary" onClick={() => go("create", { kind: "solution" })}><Icon n="edit_note" /> Write solution</button>
              <button className="btn tonal" onClick={() => go("create", { kind: "question" })}><Icon n="help" /> Ask question</button>
            </div>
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
        {loading && !posts.length && <PostSkeletons />}
        {!loading && !posts.length && (
          <div className="empty">{title === "bookmarks" ? "Nothing saved yet. Use Save on any post to find it here later." : "No posts match these filters yet."}
            {title !== "bookmarks" && <div><button className="btn primary" style={{ marginTop: 14 }} onClick={() => go("create", { kind: "solution" })}><Icon n="edit_note" /> Write the first one</button></div>}</div>
        )}
        {more && <button className="btn tonal wide" disabled={loading} onClick={() => load(posts.length)}>Load more</button>}
      </div>
      <Rail me={me} stats={stats} go={go} openPost={openPost} />
    </div>
  );
}
