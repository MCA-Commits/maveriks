import { useEffect, useState } from "react";
import { postModel } from "../models/postModel";

export function usePostCardController({ post, me, onDeleted, startOpen }) {
  const [p, setP] = useState(post);
  const [open, setOpen] = useState(startOpen);
  const [reporting, setReporting] = useState(false);
  useEffect(() => setP(post), [post]);

  const vote = async () => setP({ ...p, ...(await postModel.upvote(p.id)) });
  const mark = async () => setP({ ...p, ...(await postModel.bookmark(p.id)) });
  const remove = async () => {
    if (confirm("Delete this post and all its comments?")) { await postModel.remove(p.id); onDeleted?.(p.id); }
  };
  const setCommentCount = (n) => setP((x) => ({ ...x, comment_count: n }));

  return { p, mine: p.user.id === me.id, open, setOpen, reporting, setReporting, vote, mark, remove, setCommentCount };
}
