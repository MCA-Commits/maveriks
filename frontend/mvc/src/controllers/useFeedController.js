import { useCallback, useEffect, useState } from "react";
import { postModel } from "../models/postModel";

/** Paginated post list. `params` is a plain object of query filters; `deps` re-triggers a fresh load. */
export function usePostList(params, pageSize, deps = [], debounceMs = 0) {
  const [posts, setPosts] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (skip = 0) => {
    setLoading(true);
    const r = await postModel.list({ ...params, limit: pageSize, skip }).catch(() => []);
    setPosts((p) => (skip ? [...p, ...r] : r));
    setMore(r.length === pageSize);
    setLoading(false);
  }, [JSON.stringify(params), pageSize]);

  useEffect(() => {
    const t = setTimeout(() => load(0), debounceMs);
    return () => clearTimeout(t);
  }, deps);

  const loadMore = () => load(posts.length);
  const removePost = (id) => setPosts((x) => x.filter((y) => y.id !== id));
  const prependPost = (p) => setPosts((x) => [p, ...x]);
  const setCommentCount = (id, n) => setPosts((x) => x.map((y) => (y.id === id ? { ...y, comment_count: n } : y)));

  return { posts, more, loading, loadMore, removePost, prependPost, setCommentCount };
}

export function useFeedController(onPosted) {
  const list = usePostList({}, 20, []);
  const created = (p) => { list.prependPost(p); onPosted(); };
  const deleted = (id) => { list.removePost(id); onPosted(); };
  return { ...list, created, deleted };
}
