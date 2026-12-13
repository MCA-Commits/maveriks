import { useEffect, useRef, useState } from "react";
import { Icon } from "./ui";

const KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
const CATS = [
  { v: "Suggestion", icon: "lightbulb", hint: "An idea to make LeetBlog better." },
  { v: "Bug", icon: "bug_report", hint: "Something broke. Tell us what you did and what happened." },
  { v: "Other", icon: "chat", hint: "Anything else on your mind." },
];
const MIN = 10;
const MAX = 2000;

export default function Feedback({ me, view, onClose }) {
  const [cat, setCat] = useState("Suggestion");
  const [msg, setMsg] = useState("");
  const [state, setState] = useState("form");
  const [err, setErr] = useState("");
  const areaRef = useRef(null);
  const dialogRef = useRef(null);
  const closeTimer = useRef(null);

  const trimmed = msg.trim().length;
  const tooShort = trimmed < MIN;
  const current = CATS.find((c) => c.v === cat);

  useEffect(() => { areaRef.current?.focus(); }, []);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // Escape closes; Tab stays inside the dialog.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && state !== "busy") return onClose();
      if (e.key !== "Tab" || !dialogRef.current) return;
      const f = dialogRef.current.querySelectorAll("button:not([disabled]), textarea, [href], input, select");
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, state]);

  const send = async () => {
    if (state === "busy") return;
    if (tooShort) { setErr(`Please write at least ${MIN} characters (you have ${trimmed}).`); areaRef.current?.focus(); return; }
    setState("busy"); setErr("");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: KEY, subject: `KEC LeetBlog feedback: ${cat}`, from_name: me.name, email: me.email,
          category: cat, message: msg.trim(), page: view, botcheck: "",
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Could not send feedback.");
      setState("done");
      closeTimer.current = setTimeout(onClose, 4000);
    } catch (e) {
      setErr(e.message || "Could not send feedback. Check your connection and try again.");
      setState("form");
    }
  };

  const onAreaKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); send(); } };

  return (
    <div className="modal over" onClick={() => state !== "busy" && onClose()}>
      <div ref={dialogRef} className="dialog card" role="dialog" aria-modal="true" aria-label="Send feedback" onClick={(e) => e.stopPropagation()}>
        {state === "done" ? (<>
          <h3><span><Icon n="check_circle" /> Thank you</span></h3>
          <p>Your feedback was sent. We read every message.</p>
          <p className="mut">If it needs a reply, we’ll write to {me.email}.</p>
          <button className="btn primary" autoFocus onClick={onClose}>Close</button>
        </>) : (<>
          <div className="spread">
            <h3><span><Icon n="feedback" /> Send feedback</span></h3>
            <button className="btn" aria-label="Close feedback" onClick={onClose} disabled={state === "busy"}><Icon n="close" /></button>
          </div>
          {!KEY && <p className="error">Feedback isn't set up yet. Add VITE_WEB3FORMS_ACCESS_KEY to frontend/.env.</p>}

          <div className="chips" role="group" aria-label="Feedback type">
            {CATS.map((c) => (
              <button key={c.v} aria-pressed={cat === c.v} className={`fchip ${cat === c.v ? "on" : ""}`} onClick={() => setCat(c.v)}>
                {cat === c.v ? <Icon n="check" /> : <Icon n={c.icon} />}{c.v}
              </button>
            ))}
          </div>
          <p className="mut">{current.hint}</p>

          <textarea
            ref={areaRef} maxLength={MAX} rows={6} aria-label="Your feedback" aria-invalid={!!err}
            placeholder={cat === "Bug" ? "What did you do, what did you expect, and what happened instead?" : "What could be better? Ideas, problems, anything."}
            value={msg} onChange={(e) => { setMsg(e.target.value); if (err) setErr(""); }} onKeyDown={onAreaKey}
          />
          <div className="spread mut">
            <span>Sent with your name and {me.email} so we can reply.</span>
            <span aria-live="polite" style={{ color: msg.length > MAX - 100 ? "var(--error, #b3261e)" : undefined }}>{msg.length} / {MAX}</span>
          </div>
          <p className="mut">Page: {view}</p>

          {err && <p className="error" role="alert">{err}</p>}
          <div className="row end">
            <button className="btn" onClick={onClose} disabled={state === "busy"}>Cancel</button>
            <button className="btn primary" disabled={state === "busy" || !KEY || !trimmed} onClick={send} title="Ctrl/⌘ + Enter">
              <Icon n="send" /> {state === "busy" ? "Sending…" : "Send"}
            </button>
          </div>
        </>)}
      </div>
    </div>
  );
}
