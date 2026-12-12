async function req(path, opts = {}) {
  const res = await fetch("/api" + path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    let msg = "Something went wrong. Try again.";
    try {
      const d = (await res.json()).detail;
      if (typeof d === "string") msg = d;
      else if (Array.isArray(d)) {
        const names = { explanation: "Explanation", title: "Headline", number: "LeetCode #", url: "Problem link", difficulty: "Difficulty",
          time_complexity: "Time complexity", space_complexity: "Space complexity", tags: "Tags", code: "Code", text: "Comment", password: "Password", audio: "Voice note", reason: "Reason", name: "Name", email: "Email" };
        msg = d.map((e) => { const k = e.loc?.[e.loc.length - 1]; return `${names[k] || k}: ${String(e.msg).replace(/^Value error, /, "")}`; }).join(". ");
      }
    } catch {}
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  get: (p) => req(p),
  post: (p, body) => req(p, { method: "POST", body: JSON.stringify(body ?? {}) }),
  del: (p) => req(p, { method: "DELETE" }),
};

export function timeAgo(iso) {
  const m = (Date.now() - new Date(iso).getTime()) / 60000;
  if (m < 1) return "just now";
  if (m < 60) return `${Math.floor(m)}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== "" && v != null && v !== false && p.set(k, v));
  return "?" + p.toString();
};

// ISO days (IST) ending today, oldest first
export function daysBack(n) {
  const [y, m, d] = todayIST().split("-").map(Number);
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(y, m - 1, d - (n - 1 - i))).toISOString().slice(0, 10));
}

export const LANGS = ["Python 3", "Java", "C++", "C", "JavaScript", "TypeScript", "Go", "Rust", "Kotlin", "C#"];
const EXT = { python: "py", java: "java", "c++": "cpp", c: "c", javascript: "js", typescript: "ts", go: "go", rust: "rs", kotlin: "kt", "c#": "cs" };
export const ext = (l) => EXT[(l || "").split(" ")[0].toLowerCase()] || "txt";
export const TAGS = ["Arrays", "Two Pointers", "Sorting", "Hashing", "Binary Search", "Dynamic Programming", "Graphs", "Trees", "Sliding Window", "Stack", "Linked List", "Strings", "Greedy", "Backtracking"];
export const DEPTS = ["CSE", "IT", "AI&DS", "ECE", "EEE", "MECH", "CIVIL", "MCA", "Other"];
