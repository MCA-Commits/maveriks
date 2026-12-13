import { useFeedController } from "../../controllers/useFeedController";
import { usePostFormController } from "../../controllers/usePostFormController";
import PostCard from "../components/PostCard";

function PostForm({ onCreated }) {
  const { f, set, err, busy, submit } = usePostFormController(onCreated);
  return (
    <form className="card composer" onSubmit={submit}>
      <h2>Share today's problem</h2>
      <div className="row">
        <input required placeholder="Problem title, e.g. Two Sum" value={f.title} onChange={set("title")} />
        <input type="number" min="1" placeholder="LeetCode #" value={f.number} onChange={set("number")} className="narrow" />
        <select value={f.difficulty} onChange={set("difficulty")}><option>Easy</option><option>Medium</option><option>Hard</option></select>
      </div>
      <input placeholder="Problem link (optional)" value={f.url} onChange={set("url")} />
      <textarea required minLength={20} placeholder="Explain your approach in your own words: the intuition, the steps, the time and space cost." value={f.explanation} onChange={set("explanation")} />
      <div className="row"><input placeholder="Language" value={f.language} onChange={set("language")} className="narrow" /></div>
      <textarea className="code" placeholder="Your code (optional)" value={f.code} onChange={set("code")} />
      {err && <p className="error" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}>{busy ? "Publishing…" : "Publish"}</button>
    </form>
  );
}

export default function FeedPage({ me, onPosted }) {
  const { posts, more, loading, loadMore, created, deleted, setCommentCount } = useFeedController(onPosted);
  return (
    <>
      <PostForm onCreated={created} />
      {posts.map((p) => (
        <PostCard key={p.id} post={p} me={me} onDeleted={deleted}
          onCommentCount={(n) => setCommentCount(p.id, n)} />
      ))}
      {!loading && !posts.length && <p className="empty">No posts yet. Share today's problem to start the feed.</p>}
      {more && <button className="btn" disabled={loading} onClick={loadMore}>Load more</button>}
    </>
  );
}
