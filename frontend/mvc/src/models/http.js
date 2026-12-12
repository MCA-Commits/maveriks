// Low-level HTTP client used by every model.
const FIELD_NAMES = {
  explanation: "Explanation", title: "Headline", number: "LeetCode #", url: "Problem link", difficulty: "Difficulty",
  time_complexity: "Time complexity", space_complexity: "Space complexity", tags: "Tags", code: "Code", text: "Comment",
  password: "Password", audio: "Voice note", reason: "Reason", name: "Name", email: "Email",
};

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
        msg = d.map((e) => {
          const k = e.loc?.[e.loc.length - 1];
          return `${FIELD_NAMES[k] || k}: ${String(e.msg).replace(/^Value error, /, "")}`;
        }).join(". ");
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
