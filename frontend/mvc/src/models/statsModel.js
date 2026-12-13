import { api } from "./http";

export const statsModel = {
  mine: () => api.get("/stats/me"),
  leaderboard: () => api.get("/stats/leaderboard"),
  tags: () => api.get("/stats/tags"),
};
