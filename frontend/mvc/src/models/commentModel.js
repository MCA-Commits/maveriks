import { api } from "./http";

export const commentModel = {
  list: (postId) => api.get(`/posts/${postId}/comments`),
  add: (postId, text, parent_id = null, voice = {}) => api.post(`/posts/${postId}/comments`, { text, parent_id, ...voice }),
  like: (id) => api.post(`/comments/${id}/like`),
  remove: (id) => api.del(`/comments/${id}`),
  audioUrl: (id) => `/api/comments/${id}/audio`,
  /** Ids of a comment and all of its descendants. */
  descendantsOf(list, id) {
    const gone = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      list.forEach((c) => { if (c.parent_id && gone.has(c.parent_id) && !gone.has(c.id)) { gone.add(c.id); grew = true; } });
    }
    return gone;
  },
};
