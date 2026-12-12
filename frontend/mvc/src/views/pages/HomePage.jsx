import { useHomeController, HOME_TABS } from "../../controllers/useHomeController";
import { Icon } from "../components/ui";
import PostCard from "../components/PostCard";
import Rail from "../components/Rail";

export default function HomePage({ me, stats, go, openPost, title }) {
  const { sort, setSort, kind, setKind, kinds, posts, more, loading, loadMore, removePost } = useHomeController(title);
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
          <div className="seg">{HOME_TABS.map(([v, l]) => <button key={v} className={sort === v ? "on" : ""} onClick={() => setSort(v)}>{l}</button>)}</div>
          <div className="chips">{kinds.map(([v, l]) => (
            <button key={v} className={`fchip ${kind === v ? "on" : ""}`} onClick={() => setKind(v)}>{kind === v && <Icon n="check" />}{l}</button>))}</div>
        </div>
        {posts.map((p) => (
          <PostCard key={p.id} post={p} me={me} onTag={(t) => go("explore", { tag: t })} onDeleted={removePost} />
        ))}
        {!loading && !posts.length && (
          <p className="empty">{title === "bookmarks" ? "Nothing saved yet. Use Save on any post." : "No posts match. Be the first to write one."}</p>
        )}
        {more && <button className="btn tonal wide" disabled={loading} onClick={loadMore}>Load more</button>}
      </div>
      <Rail me={me} stats={stats} go={go} openPost={openPost} />
    </div>
  );
}
