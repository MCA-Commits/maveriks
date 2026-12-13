import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { Icon, PostSkeletons } from "./ui";
import PostForm from "./PostForm";
import PostCard from "./PostCard";

const PAGE = 20;

export default function Feed({ me, onPosted }) {
  const [posts, setPosts] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTop, setShowTop] = useState(false);
  const reqId = useRef(0);

  const load = useCallback(async (skip = 0) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const r = await api.get(`/posts?skip=${skip}&limit=${PAGE}`);
      if (id !== reqId.current) return;
      // De-duplicate in case new posts shifted the pagination window.
      setPosts((p) => {
        if (!skip) return r;
        const seen = new Set(p.map((x) => x.id));
        return [...p, ...r.filter((x) => !seen.has(x.id))];
      });
      setMore(r.length === PAGE);
    } catch (e) {
      if (id !== reqId.current) return;
      setError(e?.message || "Could not load the feed.");
    }
    if (id === reqId.current) setLoading(false);
  }, []);

  useEffect(() => { load(0); }, [load]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 800);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const addPost = (p) => { setPosts((x) => [p, ...x.filter((y) => y.id !== p.id)]); onPosted?.(); };
  const removePost = (id) => { setPosts((x) => x.filter((y) => y.id !== id)); onPosted?.(); };
  const setCount = (id, n) => setPosts((x) => x.map((y) => (y.id === id ? { ...y, comment_count: n } : y)));

  return (
    <>
      <PostForm onCreated={addPost} />

      <div className="spread" style={{ margin: "8px 0" }}>
        <b className="hd">Latest posts{posts.length ? ` (${posts.length}${more ? "+" : ""})` : ""}</b>
        <button className="btn" disabled={loading} onClick={() => load(0)} aria-label="Refresh feed">
          <Icon n="refresh" /> {loading && !more && posts.length ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {posts.map((p) => (
        <PostCard
          key={p.id} post={p} me={me}
          onDeleted={() => removePost(p.id)}
          onCommentCount={(n) => setCount(p.id, n)}
        />
      ))}

      {loading && !posts.length && <PostSkeletons count={3} />}

      {error && (
        <div className="card" role="alert">
          <p className="error">{error}</p>
          <button className="btn tonal" onClick={() => load(posts.length)}><Icon n="refresh" /> Try again</button>
        </div>
      )}

      {!loading && !error && !posts.length && (
        <p className="empty">No posts yet. Share today's problem to start the feed.</p>
      )}

      {more && (
        <button className="btn wide" disabled={loading} onClick={() => load(posts.length)}>
          {loading ? "Loading…" : "Load more"}
        </button>
      )}
      {!more && !loading && posts.length >= PAGE && (
        <p className="mut" style={{ textAlign: "center" }}>You’re all caught up.</p>
      )}

      {showTop && (
        <button
          className="btn primary" aria-label="Back to top"
          style={{ position: "fixed", right: 20, bottom: 20, zIndex: 20, borderRadius: 999 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <Icon n="arrow_upward" /> Top
        </button>
      )}
    </>
  );
}
