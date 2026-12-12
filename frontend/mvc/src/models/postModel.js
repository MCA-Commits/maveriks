import { api } from "./http";
import { qs } from "./query";

export const postModel = {
  list: (params) => api.get("/posts" + qs(params)),
  create: (body) => api.post("/posts", body),
  remove: (id) => api.del(`/posts/${id}`),
  upvote: (id) => api.post(`/posts/${id}/upvote`),
  bookmark: (id) => api.post(`/posts/${id}/bookmark`),
  /** Builds the payload for the rich "Create post" page. */
  fromDraft(kind, f) {
    return {
      kind, title: f.title.trim(), number: f.number ? Number(f.number) : null,
      difficulty: kind === "discussion" ? null : f.difficulty, url: f.url || null, explanation: f.body.trim(),
      language: f.code ? f.language : null, code: f.code || null,
      time_complexity: f.tc || null, space_complexity: f.sc || null, tags: f.tags,
    };
  },
  /** Builds the payload for the quick-share form. */
  fromQuickForm: (f) => ({ ...f, number: f.number ? Number(f.number) : null, url: f.url || null, language: f.language || null, code: f.code || null }),
  /** Client-side validation; returns an error message or "". */
  validateDraft(f) {
    if (f.title.trim().length < 2) return "Add a headline (at least 2 characters).";
    if (f.body.trim().length < 20) return `Your explanation needs at least 20 characters (you have ${f.body.trim().length}).`;
    if (f.number && Number(f.number) < 1) return "LeetCode # must be 1 or higher.";
    return "";
  },
};

// Local draft persistence for the Create page
const DRAFT = "leetblog-draft";
export const draftStore = {
  load: (blank) => { try { return { ...blank, ...JSON.parse(localStorage.getItem(DRAFT)) }; } catch { return blank; } },
  save: (f) => localStorage.setItem(DRAFT, JSON.stringify(f)),
  clear: () => localStorage.removeItem(DRAFT),
};
