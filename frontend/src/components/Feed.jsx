import { useEffect, useState } from "react";
import { api } from "../api";
import PostForm from "./PostForm";
import PostCard from "./PostCard";

const PAGE = 20;

export default function Feed({ me, onPosted }) {
  const [posts, setPosts] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async (skip = 0) => {
    setLoading(true);
    const r = await api.get(`/posts?skip=${skip}&limit=${PAGE}`).catch(() => []);
    setPosts((p) => (skip ? [...p, ...r] : r));
    setMore(r.length === PAGE);
    setLoading(false);
  };
  useEffect(() => { load(0); }, []);

  return (
    <>
      <PostForm onCreated={(p) => { setPosts((x) => [p, ...x]); onPosted(); }} />
      {posts.map((p) => (
        <PostCard key={p.id} post={p} me={me}
          onDeleted={() => { setPosts((x) => x.filter((y) => y.id !== p.id)); onPosted(); }}
          onCommentCount={(n) => setPosts((x) => x.map((y) => (y.id === p.id ? { ...y, comment_count: n } : y)))} />
      ))}
      {!loading && !posts.length && <p className="empty">No posts yet. Share today's problem to start the feed.</p>}
      {more && <button className="btn" disabled={loading} onClick={() => load(posts.length)}>Load more</button>}
    </>
  );
}
