import { useEffect, useState } from "react";
import { statsModel } from "../models/statsModel";

export function useLeaderboardController() {
  const [rows, setRows] = useState(null);
  useEffect(() => { statsModel.leaderboard().then(setRows).catch(() => setRows([])); }, []);
  return { rows };
}
