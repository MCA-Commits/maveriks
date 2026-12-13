import { useEffect, useState } from "react";
import { statsModel } from "../models/statsModel";
import { daysBack, resetCountdown } from "../models/dateUtils";

export function useStreakController(me, stats) {
  const [rank, setRank] = useState(null);
  const [left, setLeft] = useState(resetCountdown());

  useEffect(() => {
    statsModel.leaderboard()
      .then((b) => { const i = b.findIndex((r) => r.user.id === me.id); setRank(i < 0 ? null : i + 1); })
      .catch(() => {});
  }, [me.id]);
  useEffect(() => { const t = setInterval(() => setLeft(resetCountdown()), 1000); return () => clearInterval(t); }, []);

  const days = daysBack(365);
  return {
    rank, left, days,
    pad: new Date(days[0] + "T00:00:00Z").getUTCDay(),
    nextIdx: stats ? stats.badges.findIndex((b) => !b.earned) : -1,
    level: (n) => (n >= 4 ? 4 : n),
  };
}
