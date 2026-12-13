import { useEffect, useState } from "react";
import { postModel } from "../models/postModel";
import { statsModel } from "../models/statsModel";

export function useRailController(stats) {
  const [top, setTop] = useState([]);
  const [board, setBoard] = useState([]);
  const [tags, setTags] = useState([]);
  useEffect(() => {
    postModel.list({ sort: "top", limit: 4 }).then(setTop).catch(() => {});
    statsModel.leaderboard().then(setBoard).catch(() => {});
    statsModel.tags().then(setTags).catch(() => {});
  }, []);
  const next = stats?.badges.find((b) => !b.earned);
  const pct = next ? Math.min(100, Math.round(((stats?.current || 0) / next.days) * 100)) : 100;
  return { top, board, tags, next, pct };
}
