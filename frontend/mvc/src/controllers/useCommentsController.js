import { useEffect, useState } from "react";
import { commentModel } from "../models/commentModel";

export function useCommentsController(postId, onCount) {
  const [list, setList] = useState(null);
  useEffect(() => { commentModel.list(postId).then(setList).catch(() => setList([])); }, [postId]);

  const sync = (next) => { setList(next); onCount(next.length); };
  const actions = {
    add: async (text, parent_id = null, voice = {}) =>
      sync([...list, await commentModel.add(postId, text, parent_id, voice)]),
    like: async (id) => {
      const r = await commentModel.like(id);
      setList((l) => l.map((c) => (c.id === id ? { ...c, ...r } : c)));
    },
    remove: async (id) => {
      await commentModel.remove(id);
      const gone = commentModel.descendantsOf(list, id);
      sync(list.filter((c) => !gone.has(c.id)));
    },
  };
  return { list, actions, roots: list?.filter((c) => !c.parent_id) ?? [] };
}
