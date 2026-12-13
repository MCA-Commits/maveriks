export function timeAgo(iso) {
  const m = (Date.now() - new Date(iso).getTime()) / 60000;
  if (m < 1) return "just now";
  if (m < 60) return `${Math.floor(m)}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// ISO days (IST) ending today, oldest first
export function daysBack(n) {
  const [y, m, d] = todayIST().split("-").map(Number);
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(y, m - 1, d - (n - 1 - i))).toISOString().slice(0, 10));
}

// Monday-first week containing today, flagged with activity from the heatmap
export function currentWeek(heat) {
  const ist = todayIST();
  const [y, m, d] = ist.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const k = new Date(Date.UTC(y, m - 1, d - dow + i)).toISOString().slice(0, 10);
    return { k, l: "MTWTFSS"[i], on: !!(heat && heat[k]), today: k === ist };
  });
}

export function resetCountdown() {
  const ist = new Date(Date.now() + 5.5 * 3600e3);
  const ms = 86400e3 - (ist.getTime() % 86400e3);
  const p = (n) => String(Math.floor(n)).padStart(2, "0");
  return `${p(ms / 3600e3)}h ${p((ms % 3600e3) / 60e3)}m ${p((ms % 60e3) / 1e3)}s`;
}
